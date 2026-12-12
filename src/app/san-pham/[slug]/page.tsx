import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import SocialFloat from "@/components/Socialfloat";
import ScrollToTopButton from "@/components/Scrolltotopbutton";
import ProductDetailClient from "@/components/san-pham/Productdetailclient";
import { sql, type Product } from "@/lib/db";
import { siteConfig } from "@/config/site";

type Params = { params: Promise<{ slug: string }> };

// Sản phẩm sửa trong admin cần hiện lên trang này mà không phải deploy lại
// — làm mới dữ liệu tối đa mỗi 60s (giống trang /blog/[slug]).
export const revalidate = 60;

async function getProduct(slug: string) {
  const rows = (await sql`
    SELECT * FROM products WHERE slug = ${slug} OR id::text = ${slug} LIMIT 1
  `) as Product[];
  return rows[0] ?? null;
}

async function getRelated(product: Product) {
  const rows = (await sql`
    SELECT * FROM products
    WHERE category = ${product.category} AND id != ${product.id}
    ORDER BY sort_order ASC, created_at ASC
    LIMIT 4
  `) as Product[];
  return rows;
}

function plainText(html: string, maxLen = 160) {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return text.length > maxLen ? `${text.slice(0, maxLen).trimEnd()}…` : text;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Sản phẩm không tồn tại | Unifarm" };

  const description = product.subtitle || plainText(product.description) || undefined;

  return {
    title: `${product.name} | Unifarm`,
    description,
    alternates: { canonical: `/san-pham/${product.slug}` },
    openGraph: {
      title: product.name,
      description,
      images: product.image ? [{ url: product.image }] : undefined,
    },
  };
}

export default async function ProductDetailPage({ params }: Params) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const related = await getRelated(product);

  // JSON-LD giúp Google hiểu đây là trang sản phẩm khi index — không bắt
  // buộc nhưng tăng cơ hội hiện rich result (giá, ảnh...) trên kết quả tìm
  // kiếm. Google yêu cầu Product phải có ít nhất 1 trong 3 trường offers/
  // review/aggregateRating — trang không có review/rating thật (tránh bịa
  // số liệu), nên luôn khai báo `offers`. Khi sản phẩm chưa có giá công khai
  // (liên hệ báo giá) thì bỏ trống `price` thay vì bịa số, chỉ khai báo
  // `availability` (sản phẩm đang được chào bán/liên hệ được, không phải
  // ngừng kinh doanh). Không khai báo `availability` theo `supply_status`
  // vì đây là text tự do (vd. "Theo mùa vụ"), không map chắc chắn được sang
  // enum của schema.org.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.subtitle || plainText(product.description) || undefined,
    image: product.gallery?.length ? product.gallery : product.image ? [product.image] : undefined,
    sku: product.id,
    brand: { "@type": "Brand", name: siteConfig.name },
    offers: {
      "@type": "Offer",
      url: `${siteConfig.url}/san-pham/${product.slug}`,
      priceCurrency: "VND",
      availability: "https://schema.org/InStock",
      ...(product.price > 0 && { price: product.price }),
    },
  };

  return (
    <div className="flex flex-1 flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SocialFloat />
      <ScrollToTopButton />
      <main className="flex-1">
        <ProductDetailClient product={product} related={related} />
      </main>
      <Footer />
    </div>
  );
}
