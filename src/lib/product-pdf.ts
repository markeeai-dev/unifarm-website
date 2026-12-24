import type { Product } from "@/lib/db";

/** Bỏ dấu tiếng Việt + ký tự đặc biệt để dùng làm tên file PDF an toàn. */
export function slugifyFileName(name: string): string {
  return (
    name
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/đ/gi, 'd')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .toLowerCase() || 'san-pham'
  );
}

/**
 * Xuất PDF tài liệu sản phẩm (tên, mô tả, bảng thông số, cam kết chất
 * lượng) từ chính dữ liệu đang hiển thị trên trang — chụp DOM bằng
 * `html2canvas` thành ảnh rồi nhúng vào PDF (`doc.addImage()`) thay vì
 * dùng font vẽ chữ trực tiếp của jsPDF, vì font mặc định của jsPDF chỉ
 * hỗ trợ Latin1/WinAnsi nên không hiển thị đúng dấu tiếng Việt lẫn tiếng
 * Nhật/Hàn/Trung; chụp ảnh thì chữ hiện đúng y hệt trên mọi ngôn ngữ.
 *
 * Dùng chung giữa popup "xem nhanh" (Productsshowcase.tsx) và trang chi
 * tiết sản phẩm (/san-pham/[slug]) — cùng 1 hàm nên định dạng PDF luôn
 * giống nhau ở cả 2 nơi.
 */
export async function downloadProductPdf(
  p: {
    name: string;
    subtitle: string;
    description: string;
    category: Product['category'];
    origin: string;
    season: string;
    packaging: string;
    storage: string;
    supply_status: string;
  },
  specs: { label: string; value: string }[],
  commitments: string[],
  certBadge: string,
  categoryLabel: string,
  t: (text: string) => string
) {
  const { jsPDF } = await import('jspdf');

  const plainDescription = p.description.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

  // jsPDF.html() (qua html2canvas) không capture đúng nội dung nếu đặt
  // container ở toạ độ âm/position:fixed ngoài màn hình — html2canvas cần
  // phần tử nằm trong luồng layout bình thường để đo/vẽ đúng. Thay vào đó,
  // bọc trong 1 wrapper cao 0px + overflow:hidden ở cuối <body> để không
  // ảnh hưởng bố cục trang nhưng vẫn "thật sự" nằm trong layout.
  const wrapper = document.createElement('div');
  wrapper.style.cssText = 'height:0;overflow:hidden;';

  const container = document.createElement('div');
  container.style.cssText =
    'width:700px;padding:40px;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a;background:#ffffff;box-sizing:border-box;';
  container.innerHTML = `
    <div style="border-bottom:4px solid #006400;padding-bottom:16px;margin-bottom:24px;">
      <div style="font-size:22px;font-weight:800;color:#006400;letter-spacing:1px;">UNIFARM</div>
      <div style="font-size:11px;color:#666;margin-top:2px;">${t('Tài liệu sản phẩm')}</div>
    </div>
    <div style="font-size:12px;color:#006400;font-weight:700;letter-spacing:1px;text-transform:uppercase;margin-bottom:6px;">${categoryLabel}</div>
    <div style="font-size:26px;font-weight:800;text-transform:uppercase;margin-bottom:6px;">${p.name}</div>
    ${p.subtitle ? `<div style="font-size:14px;color:#555;margin-bottom:10px;">${p.subtitle}</div>` : ''}
    ${certBadge ? `<div style="font-size:13px;color:#006400;font-weight:700;margin-bottom:16px;">${certBadge}</div>` : ''}
    ${plainDescription ? `<div style="font-size:13px;line-height:1.6;color:#333;margin-bottom:20px;">${plainDescription}</div>` : ''}
    ${
      specs.length
        ? `<div style="font-size:14px;font-weight:700;margin-bottom:8px;">${t('Bảng thông số')}</div>
    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:12px;">
      <tr style="background:#f0f7ee;">
        <th style="text-align:left;padding:8px;border:1px solid #ddd;width:40%;">${t('Đặc tính')}</th>
        <th style="text-align:left;padding:8px;border:1px solid #ddd;">${t('Chi tiết sản phẩm')}</th>
      </tr>
      ${specs
        .map(
          (row) =>
            `<tr><td style="padding:8px;border:1px solid #ddd;color:#555;">${row.label}</td><td style="padding:8px;border:1px solid #ddd;font-weight:600;">${row.value}</td></tr>`
        )
        .join('')}
    </table>`
        : ''
    }
    ${
      p.origin || p.season || p.packaging || p.storage || p.supply_status
        ? `<table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:12px;">
      ${p.origin ? `<tr><td style="padding:6px 8px;color:#555;width:40%;">${t('Xuất xứ / Vùng trồng')}</td><td style="padding:6px 8px;font-weight:600;">${p.origin}</td></tr>` : ''}
      ${p.season ? `<tr><td style="padding:6px 8px;color:#555;">${t('Mùa vụ')}</td><td style="padding:6px 8px;font-weight:600;">${p.season}</td></tr>` : ''}
      ${p.packaging ? `<tr><td style="padding:6px 8px;color:#555;">${t('Đóng gói')}</td><td style="padding:6px 8px;font-weight:600;">${p.packaging}</td></tr>` : ''}
      ${p.storage ? `<tr><td style="padding:6px 8px;color:#555;">${t('Bảo quản')}</td><td style="padding:6px 8px;font-weight:600;">${p.storage}</td></tr>` : ''}
      ${p.supply_status ? `<tr><td style="padding:6px 8px;color:#555;">${t('Khả năng cung ứng')}</td><td style="padding:6px 8px;font-weight:600;">${p.supply_status}</td></tr>` : ''}
    </table>`
        : ''
    }
    ${
      commitments.length
        ? `<div style="font-size:14px;font-weight:700;margin-bottom:8px;">${t('Cam kết chất lượng')}</div>
    <ul style="font-size:12px;line-height:1.8;color:#333;margin:0 0 24px 18px;padding:0;">
      ${commitments.map((c) => `<li>${c}</li>`).join('')}
    </ul>`
        : ''
    }
    <div style="border-top:1px solid #ddd;padding-top:14px;font-size:11px;color:#777;">
      <div>Unifarm — 0833 780 126 — unifarmkeyhome@gmail.com</div>
      <div>158, Đường Ngô Gia Tự, Phường Thủ Dầu Một, Tp. Hồ Chí Minh</div>
    </div>
  `;
  wrapper.appendChild(container);
  document.body.appendChild(wrapper);

  try {
    // Dùng html2canvas-pro (bản fork có hỗ trợ hàm màu CSS hiện đại như
    // oklch()) thay vì html2canvas gốc — Tailwind CSS v4 định nghĩa bảng
    // màu mặc định bằng oklch(), còn html2canvas gốc không parse được hàm
    // này và ném lỗi "unsupported color function oklch" khi chụp DOM.
    const { default: html2canvas } = await import('html2canvas-pro');
    const canvas = await html2canvas(container, { scale: 2, backgroundColor: '#ffffff' });

    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    const contentWidth = pageWidth - margin * 2;
    const contentHeightPerPage = pageHeight - margin * 2;

    const imgWidth = contentWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    // Cắt ảnh dài thành từng trang A4 bằng cách vẽ cùng 1 ảnh nhiều lần,
    // mỗi lần dịch lên trên 1 khoảng bằng chiều cao đã hiển thị ở các
    // trang trước — cách chuẩn để "phân trang" một ảnh cao hơn 1 trang.
    // Dùng JPEG (nén có mất mát) thay vì PNG vì nội dung chủ yếu là văn
    // bản trên nền trắng — PNG không nén tốt trường hợp này nên file
    // nặng hơn nhiều lần so với JPEG chất lượng cao, cùng độ nét.
    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    let heightLeft = imgHeight;
    let position = margin;

    doc.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
    heightLeft -= contentHeightPerPage;

    while (heightLeft > 0) {
      position = margin - (imgHeight - heightLeft);
      doc.addPage();
      doc.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
      heightLeft -= contentHeightPerPage;
    }

    doc.save(`${slugifyFileName(p.name)}.pdf`);
  } finally {
    document.body.removeChild(wrapper);
  }
}
