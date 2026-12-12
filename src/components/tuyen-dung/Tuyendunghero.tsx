/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";
import { ArrowRight, PlayCircle } from "lucide-react";
import { useIntroReady } from "@/lib/use-intro-ready";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

/**
 * TuyenDungHero — banner đầu trang Tuyển dụng.
 * Nav/logo dùng chung HomeTopHeader (render toàn site trong layout.tsx).
 * Bên dưới là phần giới thiệu chương trình tuyển dụng + lộ trình cấp bậc.
 */

const STATS = [
  { value: "5", label: "Đội ngũ" },
  { value: "7", label: "Cấp bậc" },
  { value: "100%", label: "KPI minh bạch" },
  { value: "∞", label: "Cơ hội phát triển" },
];

export default function TuyenDungHero() {
  const [mounted, setMounted] = useState(false);
  const introReady = useIntroReady();
  const { t } = useLanguage();

  useEffect(() => {
    if (introReady) setMounted(true);
  }, [introReady]);

  return (
    <div className="w-full">
      {/* ================= HERO ================= */}
      <section data-section="tuyen-dung-hero" className="relative isolate w-full overflow-hidden">
        {/* ================= NỘI DUNG HERO ================= */}
        <div
          className="relative flex flex-col items-center justify-center px-6 py-16 text-center sm:py-20"
          style={{
            backgroundImage:
              "linear-gradient(rgba(6,48,27,0.82), rgba(6,48,27,0.9)), url('/images/banana/banana-plantation-aerial.jpg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <span
            className={`mb-9 inline-flex items-center gap-2 rounded-full border border-[#FFFACD]/40 bg-[#FFFACD]/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#FFFACD] transition-all duration-700 ${
              mounted ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
            }`}
          >
            <span className="hero-badge-dot h-1.5 w-1.5 rounded-full bg-[#FFFACD]" />
            🌱 {t("Gia nhập Unifarm")}
          </span>

          <h1
            className={`max-w-3xl text-3xl font-extrabold uppercase leading-[1.05] tracking-tight text-white transition-all delay-100 duration-700 sm:text-5xl ${
              mounted ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
            }`}
          >
            {t("Cùng Unifarm")}{" "}
            <span className="text-[#FFFACD]">{t("học cách sống cùng cây trồng")}</span>
          </h1>

          <p
            className={`mx-auto mt-5 max-w-2xl text-sm font-light text-white/60 transition-all delay-150 duration-700 sm:text-lg ${
              mounted ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
            }`}
          >
            {t("Hiểu cây, hiểu nghề và tạo ra những sản phẩm tốt hơn mỗi ngày.")}
          </p>

          <div
            className={`mt-8 flex flex-col items-center gap-3 transition-all delay-200 duration-700 ${
              mounted ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
            }`}
          >
            <a
              href="mailto:tuyendung@unifarm.com?subject=%E1%BB%A8ng%20tuy%E1%BB%83n%20t%E1%BA%A1i%20Unifarm"
              className="inline-flex items-center gap-3 rounded-lg bg-gradient-to-r from-[#006400] to-[#FFFACD] px-5 py-3.5 text-sm font-bold uppercase tracking-wide text-white shadow-[0_12px_35px_rgba(0,100,0,0.45)] transition-transform duration-300 hover:-translate-y-1 hover:scale-105 sm:px-7"
              style={{ textShadow: "0 1px 3px rgba(6,48,27,0.5)" }}
            >
              {t("Khám phá cơ hội nghề nghiệp")}
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/20">
                <ArrowRight size={14} />
              </span>
            </a>

            <a
              href="#gioi-thieu-unifarm"
              className="inline-flex items-center gap-2.5 rounded-[10px] border border-white/25 bg-white/5 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:border-[#FFFACD]/60 hover:bg-[#FFFACD]/10"
            >
              <PlayCircle size={17} />
              {t("Tìm hiểu về Unifarm")}
            </a>
          </div>

          {/* <div
            className={`mt-10 grid w-full max-w-3xl grid-cols-2 gap-px overflow-hidden rounded-lg border border-white/10 bg-white/10 transition-all delay-[350ms] duration-700 sm:grid-cols-4 ${
              mounted ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
            }`}
          >
            {STATS.map((s) => (
              <div
                key={s.label}
                className="bg-white/[0.03] px-4 py-4 text-center transition-colors hover:bg-[#FFFACD]/10"
              >
                <div className="text-3xl font-black leading-none text-[#FFFACD]">
                  {s.value}
                </div>
                <div className="mt-1.5 text-[11px] font-medium uppercase tracking-wide text-white/45">
                  {s.label}
                </div>
              </div>
            ))}
          </div> */}
        </div>
      </section>

      <style>{`
        @keyframes hero-badge-blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
        .hero-badge-dot {
          animation: hero-badge-blink 2s infinite;
        }
      `}</style>
    </div>
  );
}
