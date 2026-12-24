// Chấm điểm SEO kiểu Yoast — chạy hoàn toàn phía client trong lúc soạn bài,
// không đụng tới schema DB. "Từ khoá chính" chỉ dùng tạm trong phiên soạn
// bài (không lưu lại) để đưa ra gợi ý ngay khi đang viết, giống cách Yoast
// yêu cầu nhập focus keyphrase mỗi khi mở bài để phân tích.

export type SeoCheckStatus = "good" | "ok" | "bad";

export type SeoCheck = {
  id: string;
  label: string;
  status: SeoCheckStatus;
  message: string;
};

export type SeoScoreResult = {
  score: number; // 0-100
  grade: "good" | "ok" | "bad";
  checks: SeoCheck[];
};

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

function stripHtml(html: string) {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function slugify(text: string) {
  return normalize(text)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const STATUS_WEIGHT: Record<SeoCheckStatus, number> = { good: 1, ok: 0.5, bad: 0 };

export function computeSeoScore(input: {
  title: string;
  excerpt: string;
  content: string;
  focusKeyword: string;
}): SeoScoreResult {
  const { title, excerpt, content, focusKeyword } = input;
  const kw = normalize(focusKeyword.trim());
  const plainContent = stripHtml(content);
  const wordCount = countWords(plainContent);
  const checks: SeoCheck[] = [];

  const has = (haystack: string) => kw.length > 0 && normalize(haystack).includes(kw);

  // 1. Từ khoá trong tiêu đề
  checks.push(
    has(title)
      ? { id: "kw-title", label: "Từ khoá trong tiêu đề", status: "good", message: "Tiêu đề có chứa từ khoá chính." }
      : { id: "kw-title", label: "Từ khoá trong tiêu đề", status: "bad", message: "Tiêu đề chưa chứa từ khoá chính." }
  );

  // 2. Độ dài tiêu đề (SEO title ~ 40-60 ký tự)
  const titleLen = title.trim().length;
  checks.push(
    titleLen >= 40 && titleLen <= 60
      ? { id: "title-len", label: "Độ dài tiêu đề", status: "good", message: `Tiêu đề dài ${titleLen} ký tự — phù hợp.` }
      : titleLen > 0
      ? { id: "title-len", label: "Độ dài tiêu đề", status: "ok", message: `Tiêu đề dài ${titleLen} ký tự — nên trong khoảng 40–60 ký tự.` }
      : { id: "title-len", label: "Độ dài tiêu đề", status: "bad", message: "Chưa có tiêu đề." }
  );

  // 3. Từ khoá trong mô tả ngắn (excerpt / meta description)
  checks.push(
    has(excerpt)
      ? { id: "kw-excerpt", label: "Từ khoá trong mô tả ngắn", status: "good", message: "Mô tả ngắn có chứa từ khoá chính." }
      : { id: "kw-excerpt", label: "Từ khoá trong mô tả ngắn", status: "bad", message: "Mô tả ngắn chưa chứa từ khoá chính." }
  );

  // 4. Độ dài mô tả ngắn (~120-156 ký tự, giống meta description)
  const excerptLen = excerpt.trim().length;
  checks.push(
    excerptLen >= 120 && excerptLen <= 156
      ? { id: "excerpt-len", label: "Độ dài mô tả ngắn", status: "good", message: `Mô tả dài ${excerptLen} ký tự — phù hợp.` }
      : excerptLen > 0
      ? { id: "excerpt-len", label: "Độ dài mô tả ngắn", status: "ok", message: `Mô tả dài ${excerptLen} ký tự — nên trong khoảng 120–156 ký tự.` }
      : { id: "excerpt-len", label: "Độ dài mô tả ngắn", status: "bad", message: "Chưa có mô tả ngắn." }
  );

  // 5. Từ khoá trong đoạn mở đầu
  const firstParaMatch = content.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  const firstPara = firstParaMatch ? stripHtml(firstParaMatch[1]) : plainContent.slice(0, 200);
  checks.push(
    has(firstPara)
      ? { id: "kw-intro", label: "Từ khoá trong đoạn mở đầu", status: "good", message: "Đoạn mở đầu có chứa từ khoá chính." }
      : { id: "kw-intro", label: "Từ khoá trong đoạn mở đầu", status: "bad", message: "Đoạn mở đầu chưa chứa từ khoá chính." }
  );

  // 6. Mật độ từ khoá trong toàn bài (~0.5%-3%)
  if (kw) {
    const kwWordCount = kw.split(/\s+/).length;
    const occurrences = normalize(plainContent).split(kw).length - 1;
    const density = wordCount > 0 ? (occurrences * kwWordCount * 100) / wordCount : 0;
    checks.push(
      density >= 0.5 && density <= 3
        ? { id: "kw-density", label: "Mật độ từ khoá", status: "good", message: `Mật độ ${density.toFixed(1)}% — phù hợp.` }
        : density > 3
        ? { id: "kw-density", label: "Mật độ từ khoá", status: "ok", message: `Mật độ ${density.toFixed(1)}% — hơi dày, tránh lặp từ khoá quá nhiều.` }
        : { id: "kw-density", label: "Mật độ từ khoá", status: "bad", message: `Mật độ ${density.toFixed(1)}% — nên nhắc từ khoá nhiều hơn trong bài.` }
    );
  }

  // 7. Độ dài nội dung (>= 300 từ)
  checks.push(
    wordCount >= 300
      ? { id: "content-len", label: "Độ dài nội dung", status: "good", message: `Bài viết có ${wordCount} từ — đủ dài.` }
      : wordCount >= 150
      ? { id: "content-len", label: "Độ dài nội dung", status: "ok", message: `Bài viết có ${wordCount} từ — nên viết thêm, tối thiểu 300 từ.` }
      : { id: "content-len", label: "Độ dài nội dung", status: "bad", message: `Bài viết chỉ có ${wordCount} từ — quá ngắn cho SEO.` }
  );

  // 8. Từ khoá trong slug (URL) — slug tự sinh từ tiêu đề
  const slug = slugify(title);
  const kwSlug = slugify(focusKeyword);
  checks.push(
    kwSlug.length > 0 && slug.includes(kwSlug)
      ? { id: "kw-slug", label: "Từ khoá trong đường dẫn (URL)", status: "good", message: "Đường dẫn bài viết có chứa từ khoá chính." }
      : { id: "kw-slug", label: "Từ khoá trong đường dẫn (URL)", status: "bad", message: "Đường dẫn bài viết (tạo từ tiêu đề) chưa chứa từ khoá chính." }
  );

  // 9. Có tiêu đề phụ (H2/H3) để chia nhỏ nội dung
  const headingCount = (content.match(/<h[23][^>]*>/gi) || []).length;
  checks.push(
    headingCount >= 2
      ? { id: "headings", label: "Tiêu đề phụ (H2/H3)", status: "good", message: `Bài viết có ${headingCount} tiêu đề phụ.` }
      : headingCount === 1
      ? { id: "headings", label: "Tiêu đề phụ (H2/H3)", status: "ok", message: "Bài viết chỉ có 1 tiêu đề phụ — nên chia nhỏ thêm." }
      : { id: "headings", label: "Tiêu đề phụ (H2/H3)", status: "bad", message: "Bài viết chưa có tiêu đề phụ (H2/H3) để chia đoạn." }
  );

  // 10. Có hình ảnh kèm alt text
  const images = content.match(/<img[^>]*>/gi) || [];
  const imagesWithAlt = images.filter((img) => /alt="[^"]+"/i.test(img));
  checks.push(
    images.length === 0
      ? { id: "images", label: "Hình ảnh minh hoạ", status: "bad", message: "Bài viết chưa có hình ảnh minh hoạ." }
      : imagesWithAlt.length === images.length
      ? { id: "images", label: "Hình ảnh minh hoạ", status: "good", message: `Có ${images.length} ảnh, đều có mô tả (alt).` }
      : { id: "images", label: "Hình ảnh minh hoạ", status: "ok", message: `Có ${images.length} ảnh nhưng ${images.length - imagesWithAlt.length} ảnh thiếu mô tả (alt).` }
  );

  const total = checks.reduce((sum, c) => sum + STATUS_WEIGHT[c.status], 0);
  const score = checks.length > 0 ? Math.round((total / checks.length) * 100) : 0;
  const grade: SeoScoreResult["grade"] = score >= 80 ? "good" : score >= 50 ? "ok" : "bad";

  return { score, grade, checks };
}
