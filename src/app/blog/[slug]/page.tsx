import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import SocialFloat from "@/components/Socialfloat";
import ScrollToTopButton from "@/components/Scrolltotopbutton";
import BlogDetailClient from "@/components/blog/Blogdetailclient";
import { sql, type BlogPost } from "@/lib/db";
import { siteConfig } from "@/config/site";

type Params = { params: Promise<{ slug: string }> };

// Bài viết sửa trong admin cần hiện lên trang này mà không phải deploy lại
// — làm mới dữ liệu tối đa mỗi 60s (giống trang /blog).
export const revalidate = 60;

async function getPost(slug: string) {
  const rows = (await sql`
    SELECT * FROM blog_posts WHERE slug = ${slug} AND status = 'published'
  `) as BlogPost[];
  return rows[0] ?? null;
}

async function getRelated(post: BlogPost) {
  const rows = (await sql`
    SELECT * FROM blog_posts
    WHERE status = 'published' AND tag = ${post.tag} AND id != ${post.id}
    ORDER BY published_at DESC
    LIMIT 3
  `) as BlogPost[];
  return rows;
}

async function getPopular(excludeId: string) {
  const rows = (await sql`
    SELECT * FROM blog_posts
    WHERE status = 'published' AND id != ${excludeId}
    ORDER BY view_count DESC NULLS LAST, published_at DESC
    LIMIT 5
  `) as BlogPost[];
  return rows;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: "Bài viết không tồn tại | Unifarm" };
  return {
    title: `${post.title} | Unifarm Blog`,
    description: post.excerpt || undefined,
    alternates: { canonical: `/blog/${post.slug}` },
  };
}

export default async function BlogDetailPage({ params }: Params) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const related = await getRelated(post);
  const popular = await getPopular(post.id);

  sql`UPDATE blog_posts SET view_count = view_count + 1 WHERE id = ${post.id}`.catch(() => {});

  // JSON-LD giúp Google hiểu đây là bài viết (ngày đăng, tác giả...) khi index
  // — không bắt buộc nhưng tăng cơ hội hiện rich result trên kết quả tìm kiếm.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt || undefined,
    image: post.cover_image ? [post.cover_image] : undefined,
    datePublished: post.published_at ?? post.created_at,
    dateModified: post.updated_at,
    author: { "@type": "Organization", name: siteConfig.name },
    publisher: { "@type": "Organization", name: siteConfig.name },
    mainEntityOfPage: { "@type": "WebPage", "@id": `${siteConfig.url}/blog/${post.slug}` },
  };

  return (
    <div className="flex flex-1 flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SocialFloat />
      <ScrollToTopButton />
      <main className="flex-1">
        <BlogDetailClient post={post} related={related} popular={popular} />
      </main>
      <Footer />
    </div>
  );
}
