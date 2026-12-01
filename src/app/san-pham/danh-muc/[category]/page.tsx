import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Footer from "@/components/Footer";
import SocialFloat from "@/components/Socialfloat";
import ScrollToTopButton from "@/components/Scrolltotopbutton";
import { sql, type Product } from "@/lib/db";
import { CATEGORIES } from "@/lib/categories";
import { ProductImage } from "@/components/ProductDetailPanel";

// Trang danh mục sản phẩm (/san-pham/danh-muc/[category]) — theo quy tắc SEO
// nội bộ: không cần làm nổi bật trong giao diện hiện tại (tab danh mục ở
// /san-pham vẫn lọc tại chỗ bằng JS như cũ), nhưng BẮT BUỘC phải tồn tại
// link thật trong source để Google index được từng danh mục riêng.

type Params = { params: Promise<{ category: string }> };

const VALID_SLUGS = CATEGORIES.filter((c) => c.id !== "all").map((c) => c.slug);

export const revalidate = 60;

export function generateStaticParams() {
  return VALID_SLUGS.map((category) => ({ category }));
}

// Param nhận vào là `slug` (SEO-friendly, tiếng Việt), không phải `id` nội bộ
// dùng trong DB — tra theo slug.
function getCategory(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug && c.id !== "all") ?? null;
}

async function getProducts(categoryId: string) {
  const rows = (await sql`
    SELECT * FROM products WHERE category = ${categoryId} ORDER BY sort_order ASC, created_at ASC
  `) as Product[];
  return rows;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { category } = await params;
  const cat = getCategory(category);
  if (!cat) return { title: "Danh mục không tồn tại | Unifarm" };

  const title = `${cat.label} | Sản phẩm Unifarm`;
  const description = `Danh sách ${cat.label.toLowerCase()} của Unifarm — sản xuất từ vùng trồng công nghệ cao, kiểm soát chất lượng nghiêm ngặt, đạt tiêu chuẩn xuất khẩu.`;

  return {
    title,
    description,
    alternates: { canonical: `/san-pham/danh-muc/${cat.slug}` },
    openGraph: { title, description },
  };
}

export default async function ProductCategoryPage({ params }: Params) {
  const { category } = await params;
  const cat = getCategory(category);
  if (!cat) notFound();

  const products = await getProducts(cat.id);
  const otherCategories = CATEGORIES.filter((c) => c.id !== "all" && c.id !== cat.id);

  return (
    <div className="flex flex-1 flex-col">
      <SocialFloat />
      <ScrollToTopButton />

      <main className="flex-1 bg-[#fffde7] bg-[url('/images/nen_vang.jpg')] bg-repeat">
        {/* Breadcrumb */}
        <div className="border-b border-neutral-200/70 bg-white/80">
          <div className="mx-auto flex max-w-[1300px] items-center gap-2 px-5 py-4 text-sm sm:px-8">
            <Link href="/san-pham" className="font-bold text-[#006400] hover:underline">
              Sản phẩm
            </Link>
            <span className="text-neutral-300">/</span>
            <span className="text-neutral-500">{cat.label}</span>
          </div>
        </div>

        <div className="mx-auto max-w-[1300px] px-5 py-12 sm:px-8 sm:py-16">
          <div className="mb-8 text-center sm:mb-10">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#006400] sm:text-sm">Danh mục</p>
            <h1 className="text-2xl font-extrabold uppercase tracking-tight text-neutral-900 sm:text-3xl lg:text-4xl">
              {cat.label}
            </h1>
          </div>

          {products.length === 0 ? (
            <p className="py-16 text-center text-sm text-neutral-400">Chưa có sản phẩm nào trong danh mục này.</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
              {products.map((p) => (
                <Link
                  key={p.id}
                  href={`/san-pham/${p.slug || p.id}`}
                  className="group border border-neutral-200 bg-white p-5 text-center transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[#006400] hover:shadow-[0_16px_30px_rgba(0,100,0,0.14)]"
                >
                  <div className="mx-auto flex h-32 items-center justify-center sm:h-40">
                    <ProductImage
                      src={p.image}
                      alt={p.name}
                      className="max-h-full w-auto object-contain transition-transform duration-500 ease-out group-hover:scale-110"
                      iconSize={40}
                      width={320}
                      height={320}
                      sizes="(max-width: 640px) 40vw, (max-width: 1024px) 25vw, 220px"
                    />
                  </div>
                  <h2 className="uppercase mt-4 text-[13px] font-bold text-neutral-800 sm:text-sm">{p.name}</h2>
                </Link>
              ))}
            </div>
          )}

          {/* Liên kết sang danh mục khác — tăng liên kết nội bộ, hỗ trợ SEO */}
          <div className="mt-14 flex flex-wrap items-center justify-center gap-3 border-t border-neutral-200 pt-8">
            <span className="text-xs font-bold uppercase tracking-wide text-neutral-400">Xem thêm danh mục khác:</span>
            {otherCategories.map((c) => (
              <Link
                key={c.id}
                href={`/san-pham/danh-muc/${c.id}`}
                className="rounded-full border border-[#006400]/30 px-4 py-1.5 text-xs font-bold text-[#006400] transition-colors hover:bg-[#006400]/5"
              >
                {c.label}
              </Link>
            ))}
            <Link
              href="/san-pham"
              className="rounded-full bg-[#006400] px-4 py-1.5 text-xs font-bold text-[#fffacd] transition-colors hover:bg-[#00520a]"
            >
              Tất cả sản phẩm
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
