/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable @typescript-eslint/no-unused-expressions */
'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { Product } from '@/lib/db';
import { useLanguage } from '@/lib/i18n/LanguageProvider';
import { downloadProductPdf } from '@/lib/product-pdf';
import {
  CATEGORIES,
  ProductDetailPanel,
  ProductGallery,
  ProductImage,
  getCertBadge,
  getProductSpecs,
  QUALITY_COMMITMENTS,
} from '@/components/ProductDetailPanel';

/**
 * ProductsShowcase — "Nông sản Unifarm"
 * -----------------------------------------------------------------
 * - Card kiểu ảnh PNG cắt nền (không khung màu sau ảnh) — viền mỏng xám,
 *   hover viền chuyển xanh lá đậm sáng rõ, ảnh phóng to nhẹ. Đúng vị trí
 *   giá tiền, hover sẽ đổi thành 3 icon tròn: xem nhanh / giỏ hàng / yêu
 *   thích.
 * - Chuyển mục (tab danh mục): card của mục cũ văng ra ngẫu nhiên theo
 *   từng hướng riêng (xoay + thu nhỏ + mờ dần, ~360ms), sau đó card của
 *   mục mới bay vào từ hướng ngẫu nhiên của chính nó và "nảy" nhẹ về
 *   đúng vị trí (easing overshoot) — so le từng thẻ để cảm giác sống
 *   động, cao cấp hơn kiểu fade-up đơn thuần. Hướng bay của mỗi card
 *   được tính cố định theo id sản phẩm (không dùng Math.random) nên
 *   không lệch giữa server/client. Bấm nhanh nhiều tab liên tiếp vẫn luôn
 *   hội tụ đúng về mục cuối cùng được chọn nhờ dọn timer cũ mỗi lần đổi.
 * -----------------------------------------------------------------
 * ẢNH: thay bằng ảnh PNG nền trong suốt thật của sản phẩm trong mảng
 * PRODUCTS trước khi lên production (ảnh demo dùng placeholder từ
 * picsum.photos chỉ để đảm bảo luôn hiển thị được).
 */

function CartIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M3 4h2l2.2 11.4a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L21 8H6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="10" cy="20.5" r="1.4" fill="currentColor" />
      <circle cx="17" cy="20.5" r="1.4" fill="currentColor" />
    </svg>
  );
}
function CheckIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function EyeIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M20 20l-4.3-4.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
function HeartIcon({ className = 'h-4 w-4', filled = false }: { className?: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} className={className}>
      <path
        d="M12 20.5s-7.5-4.6-10-9.3C.4 7.7 2 4 5.6 4c2 0 3.5 1.1 4.4 2.6C10.9 5.1 12.4 4 14.4 4 18 4 19.6 7.7 18 11.2c-2.5 4.7-10 9.3-10 9.3Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function CloseIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
function DocumentIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M7 3h7l4 4v14H7V3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M14 3v4h4" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M9.5 13h5M9.5 16.5h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
function PhoneIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M6.6 10.8c1.4 2.8 3.8 5.2 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.4c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Deterministic pseudo-random offset per product id (same on server & client —
// avoids hydration mismatches that Math.random() would cause). Spreads each
// card out to its own direction/rotation for the scatter transition.
function hashString(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h << 5) - h + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}
function getScatter(id: string) {
  const h = hashString(id);
  const angle = (h % 360) * (Math.PI / 180);
  const distance = 90 + (h % 110); // 90–200px out
  const rotate = (h % 70) - 35; // -35..35deg
  return {
    x: Math.round(Math.cos(angle) * distance),
    y: Math.round(Math.sin(angle) * distance),
    rotate,
  };
}

function IconButton({
  onClick,
  children,
  active,
  label,
}: {
  onClick: (e: React.MouseEvent) => void;
  children: React.ReactNode;
  active?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-200 sm:h-9 sm:w-9 ${
        active ? 'bg-[#006400] text-[#fffacd]' : 'bg-[#87cefa]/25 text-[#006400] hover:bg-[#006400] hover:text-[#fffacd]'
      }`}
    >
      {children}
    </button>
  );
}

export default function ProductsShowcase({ products }: { products: Product[] }) {
  const { t, tr } = useLanguage();
  const [activeCat, setActiveCat] = useState(CATEGORIES[0].id);
  const [selected, setSelected] = useState<Product | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [liked, setLiked] = useState<Set<string>>(new Set());

  // Nhận điều hướng từ Section 3 (CategoryShowcase): mục "Chuối tươi" /
  // "Dứa" đều thuộc nhóm "Trái cây tươi" nên cùng trỏ về category "fresh".
  // Nhận điều hướng từ Section 5 (NewProductAnnouncement): "#product-<id>"
  // mở thẳng chi tiết đúng sản phẩm đó (vd. sản phẩm thật gần nhất trong
  // lúc chờ sản phẩm mới chính thức ra mắt).
  useEffect(() => {
    const HASH_TO_CATEGORY: Record<string, string> = {
      'fresh-banana': 'fresh',
      'fresh-pineapple': 'fresh',
      'tissue-culture': 'seedling',
      processed: 'processed',
    };
    const applyHash = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash.startsWith('product-')) {
        const id = hash.slice('product-'.length);
        const product = products.find((p) => p.id === id);
        if (product) {
          setActiveCat(product.category);
          setSelected(product);
        }
        return;
      }
      const cat = HASH_TO_CATEGORY[hash];
      if (cat) setActiveCat(cat);
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, [products]);

  // Nhận điều hướng từ các trang khác (vd. trang Nhà máy chế biến) dạng
  // "/san-pham?category=processed#products" — query param chọn sẵn tab
  // category, còn "#products" (id có thật trên section) lo việc cuộn tới.
  useEffect(() => {
    const cat = new URLSearchParams(window.location.search).get('category');
    if (cat && CATEGORIES.some((c) => c.id === cat)) setActiveCat(cat);
  }, []);

  // ---- Scroll reveal: toàn bộ khối (tiêu đề, tabs, quick-pick, lưới sản
  // phẩm) mờ dần + trồi lên trong ~4.5s, chạy đúng 1 lần khi cuộn tới.
  const [sectionVisible, setSectionVisible] = useState(false);
  const sectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setSectionVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -60px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // ---- Scatter transition state machine -------------------------------
  // displayCat/displayQuick = what's actually rendered right now.
  // isExiting = true while the OLD cards are flying out; once that
  // finishes, displayCat swaps to the target and the NEW cards fly in
  // from their own scattered origin and settle into place.
  // A ref-tracked timer + "skip on first mount" guard means rapid clicks
  // always resolve to the last-clicked category — no leftover stale swap.
  const [displayCat, setDisplayCat] = useState(activeCat);
  const [isExiting, setIsExiting] = useState(false);
  const isFirstRun = useRef(true);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];

    setIsExiting(true);
    const t = setTimeout(() => {
      setDisplayCat(activeCat);
      setIsExiting(false);
    }, 380);
    timersRef.current.push(t);

    return () => timersRef.current.forEach(clearTimeout);
  }, [activeCat]);

  const displayed = products.filter((p) => displayCat === 'all' || p.category === displayCat);

  function handleAddToCart(id: string) {
    setAddedId(id);
    setTimeout(() => setAddedId((cur) => (cur === id ? null : cur)), 1600);
  }

  function toggleLike(id: string) {
    setLiked((cur) => {
      const next = new Set(cur);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  return (
    <section data-section="products-showcase" id="products" ref={sectionRef} className="w-full overflow-hidden bg-[#fffde7] bg-[url('/images/nen_vang.jpg')] bg-repeat">
      <style>{`
        @keyframes ps-fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes ps-scatterIn {
          0%   { opacity: 0; transform: translate(var(--sx), var(--sy)) rotate(var(--sr)) scale(0.35); }
          60%  { opacity: 1; }
          100% { opacity: 1; transform: translate(0, 0) rotate(0deg) scale(1); }
        }
        .prose-product p { margin: 0 0 0.6em; }
        .prose-product p:last-child { margin-bottom: 0; }
        .prose-product ul, .prose-product ol { margin: 0.4em 0 0.6em; padding-left: 1.25em; }
        .prose-product ul { list-style: disc; }
        .prose-product ol { list-style: decimal; }
        .prose-product a { color: #006400; text-decoration: underline; }
        .prose-product strong { color: #1c1c1c; font-weight: 700; }
        .prose-product img { max-width: 100%; height: auto; border-radius: 8px; }
      `}</style>

      <div
        className="mx-auto max-w-[1300px] px-5 py-16 sm:px-8 sm:py-20 lg:py-24"
        style={{
          transition: 'opacity 4500ms cubic-bezier(0.16,1,0.3,1), transform 4500ms cubic-bezier(0.16,1,0.3,1)',
          opacity: sectionVisible ? 1 : 0,
          transform: sectionVisible ? 'translateY(0)' : 'translateY(60px)',
        }}
      >
        {/* Heading */}
        <div className="mb-8 text-center sm:mb-10">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#006400] sm:text-sm">
            {t('Sản phẩm')}
          </p>
          <h2 className="text-2xl font-extrabold uppercase tracking-tight text-neutral-900 sm:text-3xl lg:text-4xl">
            {t('Khám Phá Sản Phẩm Unifarm')}
          </h2>
        </div>

        {/* Category tabs — link thật tới /danh-muc/[slug] (bắt buộc có
            trong source theo quy tắc SEO nội bộ), nhưng bấm vẫn chỉ lọc tại
            chỗ bằng JS như cũ (preventDefault), không đổi giao diện/hành vi. */}
        <div className="mb-8 flex flex-wrap justify-center gap-x-6 gap-y-2 border-b border-neutral-200 pb-4 sm:mb-10 sm:gap-x-10">
          {CATEGORIES.map((c) => {
            const isActive = c.id === activeCat;
            return (
              <Link
                key={c.id}
                href={c.id === 'all' ? '/san-pham' : `/danh-muc/${c.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  setActiveCat(c.id);
                }}
                className={`whitespace-nowrap border-b-2 pb-1 text-sm font-semibold transition-all duration-300 ${
                  isActive
                    ? 'border-[#006400] text-[#006400]'
                    : 'border-transparent text-neutral-400 hover:text-neutral-700'
                }`}
              >
                {t(c.label)}
              </Link>
            );
          })}
        </div>

        {/* Product grid — card cũ văng ra ngẫu nhiên (xoay + thu nhỏ + mờ
            dần) khi đổi mục, sau đó card mới của mục đích bay vào từ
            hướng ngẫu nhiên riêng và "nảy" về đúng vị trí (overshoot ease)
            — so le theo thứ tự để tạo cảm giác chuyển cảnh sống động. */}
        {displayed.length === 0 ? (
          <p className="py-16 text-center text-sm text-neutral-400">
            {t('Chưa có sản phẩm phù hợp trong mục này.')}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
            {displayed.map((p, i) => {
              const justAdded = addedId === p.id;
              const isLiked = liked.has(p.id);
              const scatter = getScatter(p.id);
              const name = tr(p.translations, 'name', p.name);

              return (
                <div
                  key={p.id}
                  className={isExiting ? 'pointer-events-none' : ''}
                  style={
                    isExiting
                      ? {
                          transform: `translate(${scatter.x}px, ${scatter.y}px) rotate(${scatter.rotate}deg) scale(0.35)`,
                          opacity: 0,
                          transition: `transform 360ms cubic-bezier(0.55,0,0.85,0.35) ${i * 18}ms, opacity 300ms ease-in ${i * 18}ms`,
                        }
                      : ({
                          '--sx': `${scatter.x}px`,
                          '--sy': `${scatter.y}px`,
                          '--sr': `${scatter.rotate}deg`,
                          animation: 'ps-scatterIn 720ms cubic-bezier(0.34,1.56,0.64,1) both',
                          animationDelay: `${i * 45}ms`,
                        } as React.CSSProperties)
                  }
                >
                  <div className="group h-full border border-neutral-200 bg-white p-5 text-center transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[#006400] hover:shadow-[0_16px_30px_rgba(0,100,0,0.14)] sm:h-auto">
                    {/* Link thật (không phải chỉ onClick) tới trang chi tiết riêng của
                        sản phẩm — để Google tìm thấy và index được từng sản phẩm. */}
                    <Link href={`/san-pham/${p.slug || p.id}`} className="block cursor-pointer" aria-label={name}>
                      {/* Ảnh PNG nền trong suốt — không còn khung màu phía sau */}
                      <div className="mx-auto flex h-32 items-center justify-center sm:h-40">
                        <ProductImage
                          src={p.image}
                          alt={name}
                          className="max-h-full w-auto object-contain transition-transform duration-500 ease-out group-hover:scale-110"
                          iconSize={40}
                          width={320}
                          height={320}
                          sizes="(max-width: 640px) 40vw, (max-width: 1024px) 25vw, 220px"
                        />
                      </div>

                      <h3 className="uppercase mt-4 text-[13px] font-bold text-neutral-800 sm:text-sm">{name}</h3>
                    </Link>

                    {/* Icon liên hệ (bấm được) <-> 3 icon hành động, đổi chỗ cho nhau khi hover, không xô lệch layout */}
                    <div className="relative mt-2 flex h-9 items-center justify-center">
                      <Link
                        href="/#contact"
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Liên hệ tư vấn giá ${name}`}
                        className="absolute inline-flex items-center gap-1.5 rounded-full bg-[#87cefa]/20 px-3 py-1 text-[12px] font-bold text-[#006400] transition-all duration-300 ease-out hover:bg-[#006400] hover:text-[#fffacd] group-hover:scale-0 group-hover:opacity-0 sm:text-[13px]"
                      >
                        <PhoneIcon className="h-3.5 w-3.5" />
                        {t('Liên hệ')}
                      </Link>
                      <div className="absolute flex items-center gap-2 scale-75 opacity-0 transition-all duration-300 ease-out group-hover:scale-100 group-hover:opacity-100">
                        <IconButton
                          label={t('Xem nhanh')}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelected(p);
                          }}
                        >
                          <EyeIcon />
                        </IconButton>
                        <IconButton
                          label={t('Thêm vào giỏ hàng')}
                          active={justAdded}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddToCart(p.id);
                          }}
                        >
                          {justAdded ? <CheckIcon /> : <CartIcon />}
                        </IconButton>
                        <IconButton
                          label={t('Yêu thích')}
                          active={isLiked}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleLike(p.id);
                          }}
                        >
                          <HeartIcon filled={isLiked} />
                        </IconButton>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ---------------- PRODUCT DETAIL PANEL ---------------- */}
      {selected && (() => {
        const s = selected;
        const translated = {
          ...s,
          name: tr(s.translations, 'name', s.name),
          subtitle: tr(s.translations, 'subtitle', s.subtitle),
          standard: tr(s.translations, 'standard', s.standard),
          description: tr(s.translations, 'description', s.description),
          specs: tr(s.translations, 'specs', s.specs),
          commitments: tr(s.translations, 'commitments', s.commitments),
          origin: tr(s.translations, 'origin', s.origin),
          season: tr(s.translations, 'season', s.season),
          packaging: tr(s.translations, 'packaging', s.packaging),
          storage: tr(s.translations, 'storage', s.storage),
          supply_status: tr(s.translations, 'supply_status', s.supply_status),
        };
        return (
        <div
          className="fixed inset-0 z-[999] flex items-center justify-center bg-[#001b0b]/80 px-4 py-8 backdrop-blur-sm sm:px-5"
          onClick={() => setSelected(null)}
        >
          <div
            data-lenis-prevent
            className="relative grid max-h-[92vh] w-full max-w-[1240px] grid-cols-1 gap-8 overflow-y-auto rounded-2xl bg-white p-6 pt-8 shadow-[0_30px_80px_rgba(0,0,0,0.35)] sm:grid-cols-[1fr_1.2fr] sm:gap-10 sm:p-9 sm:pt-10"
            style={{ animation: 'ps-fadeUp 380ms cubic-bezier(0.19,1,0.22,1) both' }}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="absolute inset-x-0 top-0 h-1.5 rounded-t-2xl bg-gradient-to-r from-[#006400] via-[#87cefa] to-[#fffacd]" />

            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label={t('Đóng')}
              className="absolute top-3 right-3 z-20 flex h-11 w-11 items-center justify-center rounded-full border-2 border-white bg-[#006400] text-white shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition-all duration-200 hover:scale-110 hover:bg-[#00520a] sm:top-4 sm:right-4"
            >
              <CloseIcon className="h-5 w-5" />
            </button>

            {/* Ảnh sản phẩm — ảnh lớn + dải thumbnail bấm để đổi ảnh xem */}
            <div className="flex min-w-0 items-center justify-center">
              <ProductGallery key={s.id} product={translated} />
            </div>

            {/* Chi tiết */}
            <div className="flex min-w-0 flex-col">
              <ProductDetailPanel
                product={translated}
                categoryLabel={(() => {
                  const catLabel = CATEGORIES.find((c) => c.id === s.category)?.label;
                  return catLabel ? t(catLabel) : null;
                })()}
                t={t}
              />

              {/* Nút kêu gọi hành động */}
              <div className="mt-auto flex flex-col gap-2.5">
                <Link
                  href={`/san-pham/${s.slug || s.id}`}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#006400]/30 px-6 py-3 text-sm font-bold text-[#006400] transition-colors duration-300 hover:bg-[#006400]/5"
                >
                  {t('Xem trang chi tiết')}
                </Link>
                <Link
                  href="/#contact"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#006400] px-6 py-3 text-sm font-bold text-[#fffacd] shadow-md transition-colors duration-300 hover:bg-[#00520a]"
                >
                  <PhoneIcon /> {t('Liên hệ mua hàng')}
                </Link>
                <button
                  type="button"
                  disabled={pdfLoading}
                  onClick={async () => {
                    setPdfLoading(true);
                    try {
                      await downloadProductPdf(
                        translated,
                        getProductSpecs(translated),
                        translated.commitments?.length
                          ? translated.commitments
                          : QUALITY_COMMITMENTS.map((c) => t(c.label)),
                        getCertBadge(translated, t),
                        (() => {
                          const catLabel = CATEGORIES.find((c) => c.id === s.category)?.label;
                          return catLabel ? t(catLabel) : '';
                        })(),
                        t
                      );
                    } catch (err) {
                      console.error('Không tạo được PDF:', err);
                      window.alert(t('Không thể tạo tài liệu PDF lúc này, vui lòng thử lại.'));
                    } finally {
                      setPdfLoading(false);
                    }
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-neutral-300 px-6 py-3 text-sm font-bold text-neutral-700 transition-colors duration-300 hover:border-[#006400] hover:text-[#006400] disabled:cursor-wait disabled:opacity-60"
                >
                  <DocumentIcon />
                  {pdfLoading ? t('Đang tạo tài liệu…') : t('Tải tài liệu sản phẩm')}
                </button>
                <p className="text-center text-[11px] text-neutral-400">{t('Thời gian phản hồi nhanh trong 24h')}</p>
              </div>
            </div>
          </div>
        </div>
        );
      })()}
    </section>
  );
}