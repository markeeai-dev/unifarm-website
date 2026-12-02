"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Sprout, CalendarCheck2, PackageCheck, Truck } from "lucide-react";
import type { Product } from "@/lib/db";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { downloadProductPdf } from "@/lib/product-pdf";
import {
  CATEGORIES,
  ProductDetailPanel,
  ProductGallery,
  ProductImage,
  getCertBadge,
  getProductSpecs,
  QUALITY_COMMITMENTS,
} from "@/components/ProductDetailPanel";

function PhoneIcon({ className = "h-4 w-4" }: { className?: string }) {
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
function DocumentIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M7 3h7l4 4v14H7V3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M14 3v4h4" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M9.5 13h5M9.5 16.5h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** Mô tả chi tiết cho từng cam kết ở QUALITY_COMMITMENTS — khớp theo label
 * gốc (tiếng Việt), dùng cho bản phóng to ở section "Cam kết chất lượng". */
const COMMITMENT_DESCRIPTIONS: Record<string, string> = {
  "Truy xuất nguồn gốc minh bạch": "Mỗi lô hàng đều có mã truy xuất, biết rõ vùng trồng và ngày thu hoạch.",
  "Kiểm soát dư lượng nghiêm ngặt (MRL)": "Kiểm nghiệm dư lượng thuốc bảo vệ thực vật tại phòng lab đạt chuẩn trước khi xuất kho.",
  "Sản xuất trên dây chuyền hiện đại": "Sơ chế, đóng gói trên dây chuyền khép kín, hạn chế tối đa tiếp xúc tay người.",
};

const PROCESS_STEPS = [
  { icon: Sprout, title: "Vùng trồng đạt chuẩn", desc: "Canh tác theo quy trình VietGAP/GlobalGAP, kiểm soát chặt từ giống, đất tới nguồn nước." },
  { icon: CalendarCheck2, title: "Thu hoạch đúng thời điểm", desc: "Thu hái khi sản phẩm đạt độ chín tối ưu để giữ trọn hương vị và dinh dưỡng." },
  { icon: PackageCheck, title: "Sơ chế & đóng gói đạt chuẩn", desc: "Phân loại, sơ chế và đóng gói theo tiêu chuẩn xuất khẩu ngay sau thu hoạch." },
  { icon: Truck, title: "Vận chuyển & bảo quản", desc: "Kiểm soát nhiệt độ xuyên suốt chuỗi cung ứng để sản phẩm đến tay bạn tươi ngon." },
];

export default function ProductDetailClient({ product, related }: { product: Product; related: Product[] }) {
  const { t, tr } = useLanguage();
  const [pdfLoading, setPdfLoading] = useState(false);

  const translated = {
    ...product,
    name: tr(product.translations, "name", product.name),
    subtitle: tr(product.translations, "subtitle", product.subtitle),
    standard: tr(product.translations, "standard", product.standard),
    description: tr(product.translations, "description", product.description),
    specs: tr(product.translations, "specs", product.specs),
    commitments: tr(product.translations, "commitments", product.commitments),
    origin: tr(product.translations, "origin", product.origin),
    season: tr(product.translations, "season", product.season),
    packaging: tr(product.translations, "packaging", product.packaging),
    storage: tr(product.translations, "storage", product.storage),
    supply_status: tr(product.translations, "supply_status", product.supply_status),
  };

  const categoryLabel = (() => {
    const label = CATEGORIES.find((c) => c.id === product.category)?.label;
    return label ? t(label) : null;
  })();
  const categorySlug = CATEGORIES.find((c) => c.id === product.category)?.slug;

  return (
    <div className="relative overflow-hidden bg-[#fffde7] bg-[url('/images/nen_vang.jpg')] bg-repeat">
      {/* Khối trang trí nền, cùng tông với các section khác trong site */}
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#87cefa]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#fffacd]/50 blur-3xl" />

      {/* Breadcrumb */}
      <div className="relative border-b border-neutral-200/70 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1240px] items-center gap-2 px-5 py-4 text-sm sm:px-8">
          <Link
            href="/san-pham"
            className="inline-flex items-center gap-1.5 font-bold text-[#006400] transition-colors hover:text-[#00520a] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> {t("Sản phẩm")}
          </Link>
          {categoryLabel && categorySlug && (
            <>
              <span className="text-neutral-300">/</span>
              <Link
                href={`/san-pham/danh-muc/${categorySlug}`}
                className="whitespace-nowrap font-bold text-[#006400] transition-colors hover:text-[#00520a] hover:underline"
              >
                {categoryLabel}
              </Link>
            </>
          )}
          <span className="text-neutral-300">/</span>
          <span className="max-w-[220px] truncate text-neutral-400 sm:max-w-[420px]">{translated.name}</span>
        </div>
      </div>

      {/* Chi tiết sản phẩm — dùng chung component với popup "xem nhanh" ở
          lưới sản phẩm, nên nội dung luôn khớp 100%. */}
      <div className="relative mx-auto max-w-[1240px] px-5 py-10 sm:px-8 sm:py-14">
        <div className="grid grid-cols-1 gap-8 rounded-2xl border border-white bg-white/95 p-6 shadow-[0_20px_50px_-12px_rgba(0,100,0,0.18)] sm:grid-cols-[1fr_1.2fr] sm:gap-10 sm:p-9">
          <div className="flex min-w-0 items-center justify-center">
            <ProductGallery key={product.id} product={translated} />
          </div>

          <div className="flex min-w-0 flex-col">
            <ProductDetailPanel product={translated} categoryLabel={categoryLabel} t={t} nameHeading="h1" />

            <div className="mt-auto flex flex-col gap-2.5">
              <Link
                href="/#contact"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#006400] px-6 py-3 text-sm font-bold text-[#fffacd] shadow-md transition-colors duration-300 hover:bg-[#00520a]"
              >
                <PhoneIcon /> {t("Liên hệ mua hàng")}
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
                      translated.commitments?.length ? translated.commitments : QUALITY_COMMITMENTS.map((c) => t(c.label)),
                      getCertBadge(translated, t),
                      categoryLabel ?? "",
                      t
                    );
                  } catch (err) {
                    console.error("Không tạo được PDF:", err);
                    window.alert(t("Không thể tạo tài liệu PDF lúc này, vui lòng thử lại."));
                  } finally {
                    setPdfLoading(false);
                  }
                }}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-neutral-300 px-6 py-3 text-sm font-bold text-neutral-700 transition-colors duration-300 hover:border-[#006400] hover:text-[#006400] disabled:cursor-wait disabled:opacity-60"
              >
                <DocumentIcon />
                {pdfLoading ? t("Đang tạo tài liệu…") : t("Tải tài liệu sản phẩm")}
              </button>
              <p className="text-center text-[11px] text-neutral-400">{t("Thời gian phản hồi nhanh trong 24h")}</p>
            </div>
          </div>
        </div>

        {/* Cam kết chất lượng — bản phóng to, chung dữ liệu với icon nhỏ
            trong ProductDetailPanel (QUALITY_COMMITMENTS) để không lệch nội dung. */}
        <div className="mt-10 rounded-2xl border border-white bg-white/95 p-6 shadow-[0_12px_36px_-16px_rgba(0,100,0,0.16)] sm:p-9">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#006400]" />
              <span className="text-[9px] font-bold uppercase tracking-[0.3em] text-[#006400]">{t("Cam kết")}</span>
            </div>
            <div className="h-px flex-1 bg-gradient-to-r from-[#006400]/25 to-transparent" />
          </div>
          <h2 className="uppercase mb-6 text-xl font-black text-neutral-900 sm:text-2xl">{t("Cam kết chất lượng Unifarm")}</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {QUALITY_COMMITMENTS.map((c, i) => (
              <div key={c.label} className="flex flex-col items-center gap-3 text-center sm:items-start sm:text-left">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#006400]/10 text-[#006400]">
                  <c.icon className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-sm font-bold text-neutral-900">{translated.commitments?.[i] ?? t(c.label)}</p>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-500">{t(COMMITMENT_DESCRIPTIONS[c.label] ?? "")}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quy trình khép kín — nội dung thương hiệu chung, không phải số
            liệu riêng của từng sản phẩm. */}
        <div className="mt-10">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#006400]" />
              <span className="text-[9px] font-bold uppercase tracking-[0.3em] text-[#006400]">{t("Quy trình")}</span>
            </div>
            <div className="h-px flex-1 bg-gradient-to-r from-[#006400]/25 to-transparent" />
          </div>
          <h2 className="uppercase mb-6 text-xl font-black text-neutral-900 sm:text-2xl">
            {t("Quy trình khép kín từ vùng trồng đến tay bạn")}
          </h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-4 sm:gap-4">
            {PROCESS_STEPS.map((step, i) => (
              <div key={step.title} className="relative rounded-xl border border-neutral-200 bg-white/95 p-5 shadow-sm">
                <span className="absolute -top-3 -left-1 flex h-7 w-7 items-center justify-center rounded-full bg-[#006400] text-xs font-black text-[#fffacd] shadow-md">
                  {i + 1}
                </span>
                <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#87cefa]/15 text-[#006400]">
                  <step.icon className="h-5 w-5" />
                </span>
                <p className="text-sm font-bold text-neutral-900">{t(step.title)}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">{t(step.desc)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Sản phẩm liên quan — cùng danh mục */}
        {related.length > 0 && (
          <div className="mt-14">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#006400]" />
                <span className="text-[9px] font-bold uppercase tracking-[0.3em] text-[#006400]">{t("Liên quan")}</span>
              </div>
              <div className="h-px flex-1 bg-gradient-to-r from-[#006400]/25 to-transparent" />
            </div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <h2 className="uppercase text-xl font-black text-neutral-900 sm:text-2xl">{t("Sản phẩm cùng danh mục")}</h2>
              {categoryLabel && categorySlug && (
                <Link
                  href={`/san-pham/danh-muc/${categorySlug}`}
                  className="text-sm font-bold text-[#006400] transition-colors hover:text-[#00520a] hover:underline"
                >
                  {t("Xem tất cả")} {categoryLabel} →
                </Link>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
              {related.map((r) => {
                const rName = tr(r.translations, "name", r.name);
                return (
                  <div
                    key={r.id}
                    className="group h-full border border-neutral-200 bg-white/95 p-5 text-center transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[#006400] hover:shadow-[0_16px_30px_rgba(0,100,0,0.14)]"
                  >
                    <Link href={`/san-pham/${r.slug || r.id}`} className="block cursor-pointer" aria-label={rName}>
                      <div className="mx-auto flex h-32 items-center justify-center sm:h-40">
                        <ProductImage
                          src={r.image}
                          alt={rName}
                          className="max-h-full w-auto object-contain transition-transform duration-500 ease-out group-hover:scale-110"
                          iconSize={40}
                          width={320}
                          height={320}
                          sizes="(max-width: 640px) 40vw, (max-width: 1024px) 25vw, 220px"
                        />
                      </div>
                      <h3 className="uppercase mt-4 text-[13px] font-bold text-neutral-800 sm:text-sm">{rName}</h3>
                    </Link>
                    <Link
                      href="/#contact"
                      aria-label={`${t("Liên hệ tư vấn giá")} ${rName}`}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#87cefa]/20 px-3 py-1 text-[12px] font-bold text-[#006400] transition-colors duration-300 hover:bg-[#006400] hover:text-[#fffacd] sm:text-[13px]"
                    >
                      <PhoneIcon className="h-3.5 w-3.5" />
                      {t("Liên hệ")}
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
