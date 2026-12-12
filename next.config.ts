import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    // URL danh mục cũ dùng id nội bộ (tiếng Anh) — đổi sang slug tiếng Việt
    // không dấu cho đúng chuẩn SEO. Giữ redirect 301 vì các URL cũ đã từng
    // lên production một thời gian ngắn, có thể đã bị crawl/chia sẻ.
    const categoryRedirects = [
      { source: "/san-pham/danh-muc/fresh", destination: "/danh-muc/trai-cay-tuoi", permanent: true },
      { source: "/san-pham/danh-muc/seedling", destination: "/danh-muc/cay-giong-nuoi-cay-mo", permanent: true },
      { source: "/san-pham/danh-muc/processed", destination: "/danh-muc/san-pham-che-bien", permanent: true },
      // Trang danh mục trước đây nằm ở /san-pham/danh-muc/[slug] — chuyển hẳn
      // ra top-level /danh-muc/[slug] cho URL ngắn gọn, đúng yêu cầu. URL cũ
      // đã từng lên production nên vẫn giữ 301 sang vị trí mới.
      { source: "/san-pham/danh-muc/trai-cay-tuoi", destination: "/danh-muc/trai-cay-tuoi", permanent: true },
      { source: "/san-pham/danh-muc/cay-giong-nuoi-cay-mo", destination: "/danh-muc/cay-giong-nuoi-cay-mo", permanent: true },
      { source: "/san-pham/danh-muc/san-pham-che-bien", destination: "/danh-muc/san-pham-che-bien", permanent: true },
    ];

    // Website cũ (WordPress/WooCommerce, có bản tiếng Anh ở /en/...) đã đổi
    // hẳn sang kiến trúc mới — Google Search Console báo hàng loạt URL cũ
    // trả 404 vì đang quét lại index đã lưu từ trước. Các URL này KHÔNG phải
    // lỗi do site mới gây ra, nhưng nên 301 những nhóm có đích tương ứng rõ
    // ràng ở site mới để giữ lại phần "tín hiệu" (backlink, tuổi index) thay
    // vì bỏ 404 hoàn toàn. Nhóm không có đích tương ứng rõ ràng (tag/, danh
    // mục WooCommerce cũ, /feed, phân trang, /cua-hang, /tai-khoan...) cố
    // tình KHÔNG redirect — ép redirect sang trang không liên quan sẽ bị
    // Google coi là "soft 404", còn tệ hơn để 404 thật.
    const legacySiteRedirects = [
      // Các mục đã gộp lại thành 1 trang duy nhất ở site mới (trước đây có
      // nhiều trang con riêng).
      // `:path+` (một hoặc nhiều đoạn) — không phải `:path*` (0 hoặc nhiều).
      // Nếu dùng `:path*`, nó khớp luôn cả chính URL hiện tại không path con
      // (vd "/gioi-thieu" khớp với path=[]) và redirect y hệt sang chính nó
      // → vòng lặp vô hạn, sập hẳn trang đang hoạt động thật.
      { source: "/gioi-thieu/:path+", destination: "/gioi-thieu", permanent: true },
      { source: "/dich-vu/:path+", destination: "/dich-vu", permanent: true },
      { source: "/he-thong-phan-phoi/:path+", destination: "/he-thong-phan-phoi", permanent: true },
      { source: "/chi-tiet-du-an/:path*", destination: "/du-an-hop-tac", permanent: true },

      // Hệ thống bài viết cũ — không giữ lại từng bài, chuyển về trang danh
      // sách blog mới.
      { source: "/tin-tuc/:path*", destination: "/blog", permanent: true },
      { source: "/goc-chia-se/:path*", destination: "/blog", permanent: true },
      { source: "/chia-se/:path*", destination: "/blog", permanent: true },

      // Các kiểu URL sản phẩm cũ (WooCommerce + custom post type cũ hơn) —
      // không còn trang chi tiết tương ứng, đưa về trang danh sách sản phẩm.
      { source: "/product/:path*", destination: "/san-pham", permanent: true },
      { source: "/chi-tiet-san-pham-nong-nghiep/:path*", destination: "/san-pham", permanent: true },
      { source: "/san-pham/page/:path*", destination: "/san-pham", permanent: true },

      { source: "/lien-he", destination: "/", permanent: true },

      // Bản tiếng Anh cũ (/en/...) — site hiện tại không có bản tiếng Anh
      // riêng (chuyển ngôn ngữ chỉ đổi chữ hiển thị, không đổi URL), nên trả
      // về trang tiếng Việt tương ứng gần nhất. Thứ tự quan trọng: các rule
      // cụ thể phải đứng TRƯỚC rule bắt tất cả "/en/:path*" ở cuối.
      { source: "/en/introduction/:path*", destination: "/gioi-thieu", permanent: true },
      { source: "/en/service/:path*", destination: "/dich-vu", permanent: true },
      { source: "/en/project-detail/:path*", destination: "/du-an-hop-tac", permanent: true },
      { source: "/en/news/:path*", destination: "/blog", permanent: true },
      { source: "/en/sharing/:path*", destination: "/blog", permanent: true },
      { source: "/en/san-pham/:path*", destination: "/san-pham", permanent: true },
      { source: "/en/product/:path*", destination: "/san-pham", permanent: true },
      { source: "/en/agricultural-products/:path*", destination: "/san-pham", permanent: true },
      { source: "/en/agricultural-products-detail/:path*", destination: "/san-pham", permanent: true },
      { source: "/en/he-thong-phan-phoi/:path*", destination: "/he-thong-phan-phoi", permanent: true },
      { source: "/en/:path*", destination: "/", permanent: true },

      // Vài slug sản phẩm cũ cụ thể đã thấy trong báo cáo 404 của GSC — sản
      // phẩm này không còn (hoặc đổi tên khác hẳn), không đoán map sang sản
      // phẩm nào hiện tại, đưa về trang danh sách để khách tự tìm sản phẩm
      // còn bán. `/san-pham/:path*` không wildcard được vì sẽ đè luôn các
      // trang sản phẩm THẬT đang hoạt động ở cùng tiền tố.
      { source: "/san-pham/chuoi-unifarm", destination: "/san-pham", permanent: true },
      { source: "/san-pham/chuoi-unifarm/", destination: "/san-pham", permanent: true },
      { source: "/san-pham/chuoi-dole", destination: "/san-pham", permanent: true },
      { source: "/san-pham/chuoi-dole/", destination: "/san-pham", permanent: true },
      { source: "/san-pham/dole-banana", destination: "/san-pham", permanent: true },
      { source: "/san-pham/dole-banana/", destination: "/san-pham", permanent: true },
      { source: "/san-pham/unifarm-banana", destination: "/san-pham", permanent: true },
      { source: "/san-pham/unifarm-banana/", destination: "/san-pham", permanent: true },
      { source: "/san-pham/hawaii-papaya-solo-sunrise", destination: "/san-pham", permanent: true },
      { source: "/san-pham/hawaii-papaya-solo-sunrise/", destination: "/san-pham", permanent: true },
      { source: "/san-pham/du-du-hawaii-solo-sunrise", destination: "/san-pham", permanent: true },
      { source: "/san-pham/du-du-hawaii-solo-sunrise/", destination: "/san-pham", permanent: true },
      { source: "/san-pham/buoi-da-xanh", destination: "/san-pham", permanent: true },
      { source: "/san-pham/buoi-da-xanh/", destination: "/san-pham", permanent: true },
      { source: "/san-pham/nhan-ido", destination: "/san-pham", permanent: true },
      { source: "/san-pham/nhan-ido/", destination: "/san-pham", permanent: true },
      { source: "/san-pham/thanh-nhan", destination: "/san-pham", permanent: true },
      { source: "/san-pham/thanh-nhan/", destination: "/san-pham", permanent: true },
      { source: "/san-pham/dua-luoi-dai-unisweet", destination: "/san-pham", permanent: true },
      { source: "/san-pham/dua-luoi-dai-unisweet/", destination: "/san-pham", permanent: true },
      { source: "/san-pham/dua-luoi-tron-ha-lan", destination: "/san-pham", permanent: true },
      { source: "/san-pham/dua-luoi-tron-ha-lan/", destination: "/san-pham", permanent: true },
      { source: "/san-pham/dua-md2-dole", destination: "/san-pham", permanent: true },
      { source: "/san-pham/dua-md2-dole/", destination: "/san-pham", permanent: true },
    ];

    return [...categoryRedirects, ...legacySiteRedirects];
  },
  images: {
    qualities: [75, 90],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
      {
        protocol: "http",
        hostname: "**",
      },
    ],
  },
};

export default nextConfig;