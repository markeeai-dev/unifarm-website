// Tách riêng khỏi ProductDetailPanel.tsx ('use client') vì đây chỉ là dữ
// liệu tĩnh — cần import được từ cả Server Component (trang danh mục
// /san-pham/danh-muc/[category]) lẫn Client Component. Import CATEGORIES
// trực tiếp từ một module 'use client' vào Server Component không hoạt
// động đúng (Next.js thay export đó bằng client reference, không phải giá
// trị JS thật), nên phải nằm ở một file thuần (không có "use client") như
// thế này.
// `id` khớp với giá trị cột `category` trong bảng products (DB) — không được
// đổi. `slug` chỉ dùng để tạo URL /san-pham/danh-muc/[slug] sao cho khớp tên
// danh mục tiếng Việt (SEO), tách riêng khỏi id nội bộ.
export type Category = { id: string; slug: string; label: string };

export const CATEGORIES: Category[] = [
  { id: "all", slug: "all", label: "Tất cả sản phẩm" },
  { id: "fresh", slug: "trai-cay-tuoi", label: "Trái cây tươi" },
  { id: "seedling", slug: "cay-giong-nuoi-cay-mo", label: "Cây giống nuôi cấy mô" },
  { id: "processed", slug: "san-pham-che-bien", label: "Sản phẩm chế biến" },
];
