// Tách riêng khỏi ProductDetailPanel.tsx ('use client') vì đây chỉ là dữ
// liệu tĩnh — cần import được từ cả Server Component (trang danh mục
// /san-pham/danh-muc/[category]) lẫn Client Component. Import CATEGORIES
// trực tiếp từ một module 'use client' vào Server Component không hoạt
// động đúng (Next.js thay export đó bằng client reference, không phải giá
// trị JS thật), nên phải nằm ở một file thuần (không có "use client") như
// thế này.
export type Category = { id: string; label: string };

export const CATEGORIES: Category[] = [
  { id: "all", label: "Tất cả sản phẩm" },
  { id: "fresh", label: "Trái cây tươi" },
  { id: "seedling", label: "Cây giống nuôi cấy mô" },
  { id: "processed", label: "Sản phẩm chế biến" },
];
