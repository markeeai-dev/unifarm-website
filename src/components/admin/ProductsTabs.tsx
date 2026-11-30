"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ImageOff, Pencil, Trash2, Loader2, ShieldCheck, Languages, ExternalLink } from "lucide-react";
import type { Product } from "@/lib/db";
import { SearchInput, EmptyState } from "@/components/admin/ui";
import { CATEGORIES, getCertBadge } from "@/components/ProductDetailPanel";

type TabId = "all" | Product["category"];

const TYPE_LABELS: Record<Product["type"], string> = {
  banana: "Chuối",
  pineapple: "Dứa",
  melon: "Dưa lưới",
  other: "Khác",
};

const TYPE_OPTIONS: Product["type"][] = ["banana", "pineapple", "melon", "other"];
const TARGET_LOCALES = ["en", "ja", "ko", "zh-TW"] as const;

function missingLocales(product: Product): string[] {
  const t = product.translations ?? {};
  return TARGET_LOCALES.filter((l) => !t[l]);
}

function formatPrice(price: number) {
  if (!price) return "Chưa có giá";
  return `${price.toLocaleString("vi-VN")} đ`;
}

function categoryLabel(category: Product["category"]) {
  return CATEGORIES.find((c) => c.id === category)?.label ?? category;
}

/** Tóm tắt mô tả (bỏ thẻ HTML) để thẻ sản phẩm ở admin có đủ thông tin
 * nhận diện nhanh mà không cần mở chi tiết. */
function plainSnippet(html: string, maxLen = 90) {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  if (!text) return "";
  return text.length > maxLen ? `${text.slice(0, maxLen).trimEnd()}…` : text;
}

function ProductCard({
  product,
  onDeleted,
}: {
  product: Product;
  onDeleted: (id: string) => void;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirm(`Xoá sản phẩm "${product.name}"? Hành động này không thể hoàn tác.`)) return;
    setDeleting(true);
    try {
      await fetch(`/api/products/${product.id}`, { method: "DELETE" });
      onDeleted(product.id);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  const snippet = plainSnippet(product.description);
  const missing = missingLocales(product);

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_50px_-18px_rgba(0,100,0,0.4)]">
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 z-10 h-1 bg-gradient-to-r from-[#006400] via-[#87cefa] to-[#fffacd] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-gray-50">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <ImageOff size={26} className="text-gray-300" />
          </div>
        )}
        <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#06301B] shadow-sm backdrop-blur-sm">
          {TYPE_LABELS[product.type]}
        </span>
        <span className="absolute right-2.5 top-2.5 rounded-full bg-black/55 px-2 py-1 text-[10px] font-bold text-white">
          #{product.sort_order}
        </span>
        {missing.length > 0 && (
          <span
            title={`Thiếu bản dịch: ${missing.join(", ")} — bấm "Dịch bù ngôn ngữ thiếu" ở trên để dịch lại`}
            className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-amber-500/90 px-2 py-1 text-[10px] font-bold text-white shadow-sm"
          >
            <Languages size={11} /> Thiếu {missing.length} ngôn ngữ
          </span>
        )}

        {/* Hover actions */}
        <div className="absolute inset-0 flex items-center justify-center gap-2.5 bg-black/40 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <Link
            href={`/san-pham/${product.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            title="Xem trang chi tiết"
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-[#06301B] shadow-sm transition-colors hover:bg-[#f2f9ee]"
          >
            <ExternalLink size={13} /> Xem
          </Link>
          <Link
            href={`/admin/products/${product.id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-[#06301B] shadow-sm transition-colors hover:bg-[#f2f9ee]"
          >
            <Pencil size={13} /> Sửa
          </Link>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-red-600 shadow-sm transition-colors hover:bg-red-50 disabled:opacity-60"
          >
            {deleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
            Xoá
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <span className="w-fit rounded-full bg-[#f2f9ee] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#006400]">
          {categoryLabel(product.category)}
        </span>
        <h3 className="mt-0.5 truncate text-sm font-bold text-[#06301B]" title={product.name}>
          {product.name}
        </h3>
        {product.subtitle && (
          <p className="truncate text-xs text-gray-500" title={product.subtitle}>
            {product.subtitle}
          </p>
        )}
        {snippet && <p className="line-clamp-2 text-xs leading-relaxed text-gray-400">{snippet}</p>}
        {getCertBadge(product) && (
          <p className="flex items-center gap-1 text-[11px] font-semibold text-[#006400]/80">
            <ShieldCheck size={12} /> {getCertBadge(product)}
          </p>
        )}
        <p className="mt-1 text-sm font-extrabold text-[#006400]">{formatPrice(product.price)}</p>
      </div>
    </div>
  );
}

export default function ProductsTabs({ products: initialProducts }: { products: Product[] }) {
  const [products, setProducts] = useState(initialProducts);
  const [activeTab, setActiveTab] = useState<TabId>("all");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | Product["type"]>("all");
  const [retranslating, setRetranslating] = useState(false);

  const handleRetranslateMissing = async () => {
    setRetranslating(true);
    try {
      const res = await fetch("/api/admin/products/retranslate", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        alert(`Lỗi: ${data?.error ?? "không rõ"}`);
        return;
      }
      const refreshed = await fetch("/api/products").then((r) => r.json());
      if (refreshed?.products) setProducts(refreshed.products);

      const lines = [
        `Đã đầy đủ sẵn: ${data.alreadyComplete}`,
        `Dịch bù thành công: ${data.fixed}`,
        `Vẫn còn thiếu: ${data.stillIncomplete}`,
      ];
      if (data.stillIncompleteNames?.length) {
        lines.push("", "Sản phẩm vẫn thiếu bản dịch (thử lại sau):", ...data.stillIncompleteNames.map((n: string) => `· ${n}`));
      }
      alert(lines.join("\n"));
    } catch {
      alert("Có lỗi khi gọi dịch bù, thử lại sau.");
    } finally {
      setRetranslating(false);
    }
  };

  const counts = useMemo(() => {
    const map: Record<TabId, number> = { all: products.length, fresh: 0, seedling: 0, processed: 0 };
    products.forEach((p) => { map[p.category] += 1; });
    return map;
  }, [products]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (activeTab !== "all" && p.category !== activeTab) return false;
      if (typeFilter !== "all" && p.type !== typeFilter) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, activeTab, typeFilter, search]);

  const handleDeleted = (id: string) => setProducts((prev) => prev.filter((p) => p.id !== id));

  return (
    <div className="mt-6">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((tab) => {
          const id = tab.id as TabId;
          const active = id === activeTab;
          return (
            <button
              key={id}
              type="button"
              onClick={() => { setActiveTab(id); setTypeFilter("all"); }}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-bold transition-colors ${
                active
                  ? "border-[#006400] bg-[#006400] text-white shadow-sm"
                  : "border-black/10 bg-white text-[#06301B]/70 hover:border-[#006400]/40 hover:text-[#006400]"
              }`}
            >
              {tab.label}
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${
                  active ? "bg-white/20 text-white" : "bg-[#f2f9ee] text-[#006400]"
                }`}
              >
                {counts[id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Tìm theo tên sản phẩm…" />
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as "all" | Product["type"])}
            className="w-full rounded-full border border-black/10 bg-white px-4 py-2.5 text-sm font-semibold text-[#06301B] outline-none focus:border-[#006400] focus:ring-4 focus:ring-[#006400]/10 sm:w-auto"
          >
            <option value="all">Tất cả loại</option>
            {TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>{TYPE_LABELS[t]}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleRetranslateMissing}
            disabled={retranslating}
            title="Quét toàn bộ sản phẩm và dịch bù ngôn ngữ nào còn thiếu (do lần lưu trước bị lỗi dịch nền)"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#006400]/20 bg-[#f2f9ee] px-4 py-2.5 text-sm font-bold text-[#006400] transition-colors hover:bg-[#006400]/10 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {retranslating ? <Loader2 size={16} className="animate-spin" /> : <Languages size={16} />}
            {retranslating ? "Đang dịch bù…" : "Dịch bù ngôn ngữ thiếu"}
          </button>
        </div>
      </div>

      {/* Grid */}
      {visible.length === 0 ? (
        <EmptyState
          message={
            products.filter((p) => p.category === activeTab).length === 0
              ? "Chưa có sản phẩm nào trong danh mục này."
              : "Không tìm thấy sản phẩm phù hợp."
          }
        />
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((product) => (
            <ProductCard key={product.id} product={product} onDeleted={handleDeleted} />
          ))}
        </div>
      )}
    </div>
  );
}
