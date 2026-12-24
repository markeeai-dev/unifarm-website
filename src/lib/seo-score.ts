// Chấm điểm SEO + độ dễ đọc kiểu Yoast — chạy hoàn toàn phía client trong
// lúc soạn bài, không đụng tới schema DB. "Từ khoá chính" chỉ dùng tạm
// trong phiên soạn bài (không lưu lại) để đưa ra gợi ý ngay khi đang viết,
// giống cách Yoast yêu cầu nhập focus keyphrase mỗi khi mở bài để phân tích.
//
// Lưu ý giới hạn (so với Yoast thật): nhận diện câu bị động và từ nối dựa
// trên danh sách từ/mẫu câu tiếng Việt cố định — là phép đo gần đúng, không
// phải phân tích ngôn ngữ học đầy đủ. Khớp từ khoá có thêm kiểu "khớp gần
// đúng" (đủ các từ của cụm từ khoá, không cần đúng thứ tự/liền nhau).

export type SeoCheckStatus = "good" | "ok" | "bad";

export type SeoCheck = {
  id: string;
  label: string;
  status: SeoCheckStatus;
  message: string;
};

export type SeoSection = {
  score: number; // 0-100
  grade: SeoCheckStatus;
  checks: SeoCheck[];
};

export type SeoScoreResult = {
  seo: SeoSection;
  readability: SeoSection;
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

function splitSentences(text: string) {
  return text
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter((s) => countWords(s) > 0);
}

/** "good" = khớp đúng cụm từ khoá; "partial" = có đủ các từ của từ khoá
 * (không cần liền nhau/đúng thứ tự) — coi như biến thể của từ khoá;
 * "none" = không tìm thấy. */
function matchKeyword(haystack: string, kw: string): "good" | "partial" | "none" {
  if (!kw) return "none";
  const h = normalize(haystack);
  if (h.includes(kw)) return "good";
  const kwWords = kw.split(/\s+/).filter(Boolean);
  if (kwWords.length > 0 && kwWords.every((w) => h.includes(w))) return "partial";
  return "none";
}

const TRANSITION_WORDS = [
  "vì vậy", "do đó", "vì thế", "cho nên", "bởi vậy",
  "tuy nhiên", "nhưng", "mặc dù", "dù vậy", "trái lại", "ngược lại",
  "ngoài ra", "bên cạnh đó", "hơn nữa", "thêm vào đó", "đồng thời",
  "mặt khác", "nói cách khác", "cụ thể là", "chẳng hạn", "ví dụ",
  "trước tiên", "đầu tiên", "tiếp theo", "sau đó", "cuối cùng",
  "nhờ đó", "kết quả là", "như vậy", "tóm lại", "nhìn chung",
];

function hasTransitionWord(sentence: string) {
  const s = normalize(sentence);
  return TRANSITION_WORDS.some((w) => s.includes(normalize(w)));
}

const PASSIVE_MARKERS = [" bi ", " duoc "]; // normalize() bỏ dấu: "bị"→"bi", "được"→"duoc"

function isPassiveLike(sentence: string) {
  const s = ` ${normalize(sentence)} `;
  return PASSIVE_MARKERS.some((m) => s.includes(m));
}

const STATUS_WEIGHT: Record<SeoCheckStatus, number> = { good: 1, ok: 0.5, bad: 0 };

function grade(checks: SeoCheck[]): SeoSection {
  const total = checks.reduce((sum, c) => sum + STATUS_WEIGHT[c.status], 0);
  const score = checks.length > 0 ? Math.round((total / checks.length) * 100) : 0;
  const g: SeoCheckStatus = score >= 80 ? "good" : score >= 50 ? "ok" : "bad";
  return { score, grade: g, checks };
}

export function computeSeoScore(input: {
  title: string;
  excerpt: string;
  content: string;
  focusKeyword: string;
  siteUrl?: string;
  otherPosts?: { id: string; title: string }[];
  currentPostId?: string;
}): SeoScoreResult {
  const { title, excerpt, content, focusKeyword, siteUrl, otherPosts = [], currentPostId } = input;
  const kw = normalize(focusKeyword.trim());
  const plainContent = stripHtml(content);
  const wordCount = countWords(plainContent);
  const seoChecks: SeoCheck[] = [];
  const readabilityChecks: SeoCheck[] = [];

  const matchToCheck = (
    id: string,
    label: string,
    haystack: string,
    goodMsg: string,
    partialMsg: string,
    badMsg: string
  ): SeoCheck => {
    const m = matchKeyword(haystack, kw);
    if (m === "good") return { id, label, status: "good", message: goodMsg };
    if (m === "partial") return { id, label, status: "ok", message: partialMsg };
    return { id, label, status: "bad", message: badMsg };
  };

  // 1. Từ khoá trong tiêu đề (chấp nhận biến thể)
  seoChecks.push(
    matchToCheck(
      "kw-title",
      "Từ khoá trong tiêu đề",
      title,
      "Tiêu đề có chứa từ khoá chính.",
      "Tiêu đề có đủ các từ của từ khoá nhưng không liền nhau — nên viết liền thành cụm.",
      "Tiêu đề chưa chứa từ khoá chính."
    )
  );

  // 2. Độ dài tiêu đề (SEO title ~ 40-60 ký tự)
  const titleLen = title.trim().length;
  seoChecks.push(
    titleLen >= 40 && titleLen <= 60
      ? { id: "title-len", label: "Độ dài tiêu đề", status: "good", message: `Tiêu đề dài ${titleLen} ký tự — phù hợp.` }
      : titleLen > 0
      ? { id: "title-len", label: "Độ dài tiêu đề", status: "ok", message: `Tiêu đề dài ${titleLen} ký tự — nên trong khoảng 40–60 ký tự.` }
      : { id: "title-len", label: "Độ dài tiêu đề", status: "bad", message: "Chưa có tiêu đề." }
  );

  // 3. Từ khoá trong mô tả ngắn (excerpt / meta description)
  seoChecks.push(
    matchToCheck(
      "kw-excerpt",
      "Từ khoá trong mô tả ngắn",
      excerpt,
      "Mô tả ngắn có chứa từ khoá chính.",
      "Mô tả ngắn có đủ các từ của từ khoá nhưng không liền nhau.",
      "Mô tả ngắn chưa chứa từ khoá chính."
    )
  );

  // 4. Độ dài mô tả ngắn (~120-156 ký tự, giống meta description)
  const excerptLen = excerpt.trim().length;
  seoChecks.push(
    excerptLen >= 120 && excerptLen <= 156
      ? { id: "excerpt-len", label: "Độ dài mô tả ngắn", status: "good", message: `Mô tả dài ${excerptLen} ký tự — phù hợp.` }
      : excerptLen > 0
      ? { id: "excerpt-len", label: "Độ dài mô tả ngắn", status: "ok", message: `Mô tả dài ${excerptLen} ký tự — nên trong khoảng 120–156 ký tự.` }
      : { id: "excerpt-len", label: "Độ dài mô tả ngắn", status: "bad", message: "Chưa có mô tả ngắn." }
  );

  // 5. Từ khoá trong đoạn mở đầu
  const firstParaMatch = content.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  const firstPara = firstParaMatch ? stripHtml(firstParaMatch[1]) : plainContent.slice(0, 200);
  seoChecks.push(
    matchToCheck(
      "kw-intro",
      "Từ khoá trong đoạn mở đầu",
      firstPara,
      "Đoạn mở đầu có chứa từ khoá chính.",
      "Đoạn mở đầu có đủ các từ của từ khoá nhưng không liền nhau.",
      "Đoạn mở đầu chưa chứa từ khoá chính."
    )
  );

  // 6. Mật độ từ khoá trong toàn bài (~0.5%-3%)
  if (kw) {
    const kwWordCount = kw.split(/\s+/).length;
    const occurrences = normalize(plainContent).split(kw).length - 1;
    const density = wordCount > 0 ? (occurrences * kwWordCount * 100) / wordCount : 0;
    seoChecks.push(
      density >= 0.5 && density <= 3
        ? { id: "kw-density", label: "Mật độ từ khoá", status: "good", message: `Mật độ ${density.toFixed(1)}% — phù hợp.` }
        : density > 3
        ? { id: "kw-density", label: "Mật độ từ khoá", status: "ok", message: `Mật độ ${density.toFixed(1)}% — hơi dày, tránh lặp từ khoá quá nhiều.` }
        : { id: "kw-density", label: "Mật độ từ khoá", status: "bad", message: `Mật độ ${density.toFixed(1)}% — nên nhắc từ khoá nhiều hơn trong bài.` }
    );
  }

  // 7. Độ dài nội dung (>= 300 từ)
  seoChecks.push(
    wordCount >= 300
      ? { id: "content-len", label: "Độ dài nội dung", status: "good", message: `Bài viết có ${wordCount} từ — đủ dài.` }
      : wordCount >= 150
      ? { id: "content-len", label: "Độ dài nội dung", status: "ok", message: `Bài viết có ${wordCount} từ — nên viết thêm, tối thiểu 300 từ.` }
      : { id: "content-len", label: "Độ dài nội dung", status: "bad", message: `Bài viết chỉ có ${wordCount} từ — quá ngắn cho SEO.` }
  );

  // 8. Từ khoá trong slug (URL) — slug tự sinh từ tiêu đề
  const slug = slugify(title);
  const kwSlug = slugify(focusKeyword);
  seoChecks.push(
    kwSlug.length > 0 && slug.includes(kwSlug)
      ? { id: "kw-slug", label: "Từ khoá trong đường dẫn (URL)", status: "good", message: "Đường dẫn bài viết có chứa từ khoá chính." }
      : { id: "kw-slug", label: "Từ khoá trong đường dẫn (URL)", status: "bad", message: "Đường dẫn bài viết (tạo từ tiêu đề) chưa chứa từ khoá chính." }
  );

  // 9. Có tiêu đề phụ (H2/H3) để chia nhỏ nội dung
  const headingCount = (content.match(/<h[23][^>]*>/gi) || []).length;
  seoChecks.push(
    headingCount >= 2
      ? { id: "headings", label: "Tiêu đề phụ (H2/H3)", status: "good", message: `Bài viết có ${headingCount} tiêu đề phụ.` }
      : headingCount === 1
      ? { id: "headings", label: "Tiêu đề phụ (H2/H3)", status: "ok", message: "Bài viết chỉ có 1 tiêu đề phụ — nên chia nhỏ thêm." }
      : { id: "headings", label: "Tiêu đề phụ (H2/H3)", status: "bad", message: "Bài viết chưa có tiêu đề phụ (H2/H3) để chia đoạn." }
  );

  // 10. Có hình ảnh kèm alt text
  const images = content.match(/<img[^>]*>/gi) || [];
  const imagesWithAlt = images.filter((img) => /alt="[^"]+"/i.test(img));
  seoChecks.push(
    images.length === 0
      ? { id: "images", label: "Hình ảnh minh hoạ", status: "bad", message: "Bài viết chưa có hình ảnh minh hoạ." }
      : imagesWithAlt.length === images.length
      ? { id: "images", label: "Hình ảnh minh hoạ", status: "good", message: `Có ${images.length} ảnh, đều có mô tả (alt).` }
      : { id: "images", label: "Hình ảnh minh hoạ", status: "ok", message: `Có ${images.length} ảnh nhưng ${images.length - imagesWithAlt.length} ảnh thiếu mô tả (alt).` }
  );

  // 11. Liên kết nội bộ / ra ngoài
  const links = [...content.matchAll(/<a\s+[^>]*href="([^"]*)"[^>]*>/gi)].map((m) => m[1]);
  const host = siteUrl ? siteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "") : "";
  const internalLinks = links.filter((href) => href.startsWith("/") || (host && href.includes(host)));
  const externalLinks = links.filter((href) => /^https?:\/\//i.test(href) && !(host && href.includes(host)));
  seoChecks.push(
    internalLinks.length > 0
      ? { id: "internal-links", label: "Liên kết nội bộ", status: "good", message: `Có ${internalLinks.length} liên kết nội bộ trong bài.` }
      : { id: "internal-links", label: "Liên kết nội bộ", status: "bad", message: "Chưa có liên kết tới trang/bài viết khác trong website." }
  );
  seoChecks.push(
    externalLinks.length > 0
      ? { id: "external-links", label: "Liên kết ra ngoài", status: "good", message: `Có ${externalLinks.length} liên kết ra nguồn bên ngoài.` }
      : { id: "external-links", label: "Liên kết ra ngoài", status: "ok", message: "Chưa có liên kết ra nguồn uy tín bên ngoài — không bắt buộc nhưng nên có." }
  );

  // 12. Trùng từ khoá với bài viết khác (so theo tiêu đề các bài khác)
  if (kw) {
    const duplicate = otherPosts.find((p) => p.id !== currentPostId && matchKeyword(p.title, kw) !== "none");
    seoChecks.push(
      duplicate
        ? { id: "dup-keyword", label: "Trùng từ khoá với bài khác", status: "bad", message: `Bài "${duplicate.title}" cũng đang nhắm từ khoá này — dễ cạnh tranh lẫn nhau trên Google.` }
        : { id: "dup-keyword", label: "Trùng từ khoá với bài khác", status: "good", message: "Không có bài viết nào khác đang dùng cùng từ khoá này." }
    );
  }

  // 13. Dữ liệu có cấu trúc (schema.org) — trang chi tiết bài viết đã tự
  // động gắn JSON-LD (BlogPosting) khi đăng, không cần thao tác gì thêm.
  seoChecks.push({
    id: "schema",
    label: "Dữ liệu có cấu trúc (Schema)",
    status: "good",
    message: "Trang bài viết tự động có dữ liệu structured data (BlogPosting) khi đăng.",
  });

  // ── Độ dễ đọc ──
  const sentences = splitSentences(plainContent);

  // 14. Độ dài câu trung bình
  if (sentences.length > 0) {
    const avgSentenceLen = sentences.reduce((sum, s) => sum + countWords(s), 0) / sentences.length;
    readabilityChecks.push(
      avgSentenceLen <= 20
        ? { id: "sentence-len", label: "Độ dài câu", status: "good", message: `Trung bình ${avgSentenceLen.toFixed(0)} từ/câu — dễ đọc.` }
        : avgSentenceLen <= 25
        ? { id: "sentence-len", label: "Độ dài câu", status: "ok", message: `Trung bình ${avgSentenceLen.toFixed(0)} từ/câu — hơi dài, nên tách bớt câu.` }
        : { id: "sentence-len", label: "Độ dài câu", status: "bad", message: `Trung bình ${avgSentenceLen.toFixed(0)} từ/câu — quá dài, khó đọc.` }
    );

    // 15. Câu dạng bị động (ước lượng qua "bị"/"được")
    const passiveCount = sentences.filter(isPassiveLike).length;
    const passiveRatio = (passiveCount / sentences.length) * 100;
    readabilityChecks.push(
      passiveRatio <= 10
        ? { id: "passive", label: "Câu bị động", status: "good", message: `Khoảng ${passiveRatio.toFixed(0)}% câu dùng "bị/được" — ổn.` }
        : passiveRatio <= 25
        ? { id: "passive", label: "Câu bị động", status: "ok", message: `Khoảng ${passiveRatio.toFixed(0)}% câu dùng "bị/được" — nên viết chủ động hơn.` }
        : { id: "passive", label: "Câu bị động", status: "bad", message: `Khoảng ${passiveRatio.toFixed(0)}% câu dùng "bị/được" — quá nhiều câu bị động.` }
    );

    // 16. Từ nối giữa các câu
    const transitionCount = sentences.filter(hasTransitionWord).length;
    const transitionRatio = (transitionCount / sentences.length) * 100;
    readabilityChecks.push(
      transitionRatio >= 30
        ? { id: "transitions", label: "Từ nối giữa các câu", status: "good", message: `${transitionRatio.toFixed(0)}% câu có từ nối — mạch văn rõ ràng.` }
        : transitionRatio >= 15
        ? { id: "transitions", label: "Từ nối giữa các câu", status: "ok", message: `${transitionRatio.toFixed(0)}% câu có từ nối — nên dùng thêm (vì vậy, tuy nhiên, ngoài ra...).` }
        : { id: "transitions", label: "Từ nối giữa các câu", status: "bad", message: `Chỉ ${transitionRatio.toFixed(0)}% câu có từ nối — các câu/đoạn rời rạc.` }
    );
  }

  // 17. Đoạn văn quá dài
  const paragraphs = [...content.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => countWords(stripHtml(m[1])));
  if (paragraphs.length > 0) {
    const maxPara = Math.max(...paragraphs);
    readabilityChecks.push(
      maxPara <= 120
        ? { id: "paragraph-len", label: "Độ dài đoạn văn", status: "good", message: "Không có đoạn văn nào quá dài." }
        : maxPara <= 150
        ? { id: "paragraph-len", label: "Độ dài đoạn văn", status: "ok", message: `Có đoạn dài ${maxPara} từ — nên chia nhỏ thêm.` }
        : { id: "paragraph-len", label: "Độ dài đoạn văn", status: "bad", message: `Có đoạn dài tới ${maxPara} từ — nên chia thành nhiều đoạn ngắn hơn.` }
    );
  }

  return { seo: grade(seoChecks), readability: grade(readabilityChecks) };
}
