"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Gửi 2 sự kiện hành vi về CDP của Markee (PostHog), đúng định dạng backend
 * Markee đọc ở màn "Hành vi khách hàng":
 *
 *  1. `scroll_depth` { page, depth_percent } — khách cuộn tới 25 / 50 / 75 /
 *     100% chiều cao trang. Mỗi mốc gửi tối đa 1 lần cho mỗi lượt xem trang
 *     (Markee tính % = số lần chạm mốc / số lượt xem trang).
 *  2. `section_view` { section, dwell_ms, page } — mỗi lần một khối (section)
 *     hiện liên tục trên màn hình ≥ 1 giây thì gửi 1 sự kiện, dwell_ms là thời
 *     gian khối đó nằm trên màn hình trong lần đó. Tên khối lấy từ thuộc tính
 *     data-section của thẻ (đã gắn cho các <section>/<footer> của website) —
 *     cùng tên này Markee dùng để gom thống kê "bấm vào khối nào".
 *
 * Mount 1 lần ở root layout, tự theo dõi đổi trang (App Router) và tắt hẳn
 * trên /admin. Nếu mã nhúng PostHog không chạy (localhost, bị chặn...) thì
 * `window.posthog` không tồn tại và mọi thứ ở đây im lặng bỏ qua.
 */

type PostHogLike = {
  capture: (
    event: string,
    properties?: Record<string, unknown>,
    options?: Record<string, unknown>,
  ) => void;
};

declare global {
  interface Window {
    posthog?: PostHogLike;
  }
}

const SCROLL_STEPS = [25, 50, 75, 100] as const;
/** Khối chỉ tính là "đã xem" khi nằm trên màn hình liên tục từ chừng này. */
const MIN_DWELL_MS = 1000;
/** Khối coi là đang hiển thị khi chiếm ≥ 50% khung nhìn hoặc ≥ 50% chính nó. */
const VISIBLE_RATIO = 0.5;
const SECTION_SELECTOR = "section, footer, [data-section]";
const INTRO_OVERLAY_ID = "site-intro-overlay";
const THRESHOLDS = Array.from({ length: 21 }, (_, i) => i / 20);

type Tracked = {
  name: string;
  visible: boolean;
  /** Mốc bắt đầu của lần xem hiện tại; null = đang không tính giờ. */
  since: number | null;
};

function send(event: string, properties: Record<string, unknown>) {
  const ph = window.posthog;
  if (!ph) return;
  ph.capture(
    event,
    properties,
    document.visibilityState === "hidden" ? { transport: "sendBeacon" } : undefined,
  );
}

export default function CdpTracking() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    const page = pathname;

    // ── 1. scroll_depth ─────────────────────────────────────────────────
    const reached = new Set<number>();
    let scrollRaf = 0;

    const checkScroll = () => {
      scrollRaf = 0;
      const doc = document.documentElement;
      const total = Math.max(doc.scrollHeight, document.body.scrollHeight);
      if (total <= 0) return;
      const viewed = window.scrollY + window.innerHeight;
      for (const step of SCROLL_STEPS) {
        if (reached.has(step)) continue;
        // Mốc 100% cho sai số vài px (cuộn mượt hay dừng lệch phần lẻ).
        const hit = step === 100 ? viewed >= total - 4 : (viewed / total) * 100 >= step;
        if (hit) {
          reached.add(step);
          // `$pathname` ghi rõ trang để khỏi lệch khi sự kiện bay ra đúng lúc
          // đang chuyển trang.
          send("scroll_depth", { page, depth_percent: step, $pathname: page });
        }
      }
    };
    const onScroll = () => {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(checkScroll);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    // Trang ngắn không cuộn được vẫn phải ghi nhận khách đã thấy tới cuối. Nhưng
    // lúc mới vào trang nội dung chưa dựng xong (ảnh, dữ liệu nạp muộn) nên
    // chiều cao còn đang tăng — chốt sớm sẽ báo "đã xem 100%" sai. Chỉ chấp nhận
    // khi chiều cao không đổi giữa 2 lần đo cách nhau 1,5 giây.
    const pageHeight = () =>
      Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
    let settleTimer = 0;
    const initialScroll = window.setTimeout(() => {
      const before = pageHeight();
      settleTimer = window.setTimeout(() => {
        // Trang lỗi/404 không có section nào thì không phải lượt đọc nội dung.
        if (!document.querySelector("section, footer, [data-section]")) return;
        if (Math.abs(pageHeight() - before) <= 4) checkScroll();
      }, 1500);
    }, 1500);

    // ── 2. section_view ─────────────────────────────────────────────────
    const tracked = new Map<Element, Tracked>();
    let autoName = 0;

    const nameOf = (el: Element): string => {
      const explicit = el.getAttribute("data-section")?.trim();
      if (explicit) return explicit;
      // Khối chưa được đặt tên: tự đặt rồi gắn ngược vào thẻ để thống kê
      // "bấm" của Markee gọi đúng cùng một tên.
      autoName += 1;
      const generated = el.id && !el.id.includes(":") ? el.id : `section-${autoName}`;
      el.setAttribute("data-section", generated);
      return generated;
    };

    const endView = (t: Tracked, now: number) => {
      if (t.since === null) return;
      const dwell = now - t.since;
      t.since = null;
      if (dwell >= MIN_DWELL_MS) {
        send("section_view", {
          section: t.name,
          dwell_ms: Math.round(dwell),
          page,
          $pathname: page,
        });
      }
    };

    // Đồng bộ đồng hồ với trạng thái hiện tại: khối đang hiển thị thì chạy giờ,
    // còn lại (hoặc tab bị ẩn / intro còn che màn hình) thì chốt và gửi.
    const sync = () => {
      const now = performance.now();
      const paused =
        document.visibilityState !== "visible" ||
        document.getElementById(INTRO_OVERLAY_ID) !== null;
      tracked.forEach((t) => {
        if (t.visible && !paused) {
          if (t.since === null) t.since = now;
        } else {
          endView(t, now);
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const t = tracked.get(entry.target);
          if (!t) continue;
          t.visible =
            entry.isIntersecting &&
            (entry.intersectionRatio >= VISIBLE_RATIO ||
              entry.intersectionRect.height >= window.innerHeight * VISIBLE_RATIO);
        }
        sync();
      },
      { threshold: THRESHOLDS },
    );

    const scan = () => {
      tracked.forEach((t, el) => {
        if (el.isConnected) return;
        endView(t, performance.now());
        observer.unobserve(el);
        tracked.delete(el);
      });
      document.querySelectorAll(SECTION_SELECTOR).forEach((el) => {
        if (tracked.has(el) || el.closest(`#${INTRO_OVERLAY_ID}`)) return;
        tracked.set(el, { name: nameOf(el), visible: false, since: null });
        observer.observe(el);
      });
    };

    scan();
    // Nội dung nạp muộn (dữ liệu từ API, component lazy...) cũng được theo dõi.
    let scanTimer = 0;
    const mutations = new MutationObserver(() => {
      window.clearTimeout(scanTimer);
      scanTimer = window.setTimeout(scan, 400);
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    const onVisibility = () => sync();
    document.addEventListener("visibilitychange", onVisibility);
    // Nhịp nền: bắt lúc intro tắt (không có sự kiện nào báo) và tab hiện lại.
    const heartbeat = window.setInterval(sync, 500);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(initialScroll);
      window.clearTimeout(settleTimer);
      window.clearTimeout(scanTimer);
      window.clearInterval(heartbeat);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      document.removeEventListener("visibilitychange", onVisibility);
      mutations.disconnect();
      observer.disconnect();
      // Chốt các khối đang xem dở của trang vừa rời (gắn đúng `page` cũ).
      const now = performance.now();
      tracked.forEach((t) => endView(t, now));
      tracked.clear();
    };
  }, [pathname]);

  return null;
}
