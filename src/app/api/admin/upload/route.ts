import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { isAdminAuthed } from "@/lib/admin-auth";
import { sql } from "@/lib/db";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_VIDEO_BYTES = 20 * 1024 * 1024; // 20MB
const ALLOWED_PREFIXES = ["image/", "video/"];

// Giới hạn chiều rộng hiển thị thực tế trên web (ảnh bìa/nội dung bài viết
// không bao giờ hiển thị rộng hơn ~1200px) — ảnh gốc từ điện thoại/máy ảnh
// thường 3000-4000px, nặng gấp nhiều lần mức cần thiết, khiến trang chi tiết
// tải chậm. Resize + nén ngay lúc upload để ảnh phục vụ qua /api/media/[id]
// luôn nhẹ, không phụ thuộc CDN riêng nào.
const MAX_IMAGE_WIDTH = 1600;

async function optimizeImage(buffer: Buffer, mimeType: string): Promise<{ buffer: Buffer; mimeType: string }> {
  // GIF (có thể animated) và SVG (vector) — sharp xử lý không phù hợp, giữ nguyên.
  if (mimeType === "image/gif" || mimeType === "image/svg+xml") {
    return { buffer, mimeType };
  }
  try {
    const img = sharp(buffer, { failOn: "none" });
    const metadata = await img.metadata();
    let pipeline = img.rotate(); // auto-xoay theo EXIF trước khi bỏ metadata
    if (metadata.width && metadata.width > MAX_IMAGE_WIDTH) {
      pipeline = pipeline.resize({ width: MAX_IMAGE_WIDTH, withoutEnlargement: true });
    }
    if (mimeType === "image/png") {
      pipeline = pipeline.png({ compressionLevel: 9 });
    } else if (mimeType === "image/webp") {
      pipeline = pipeline.webp({ quality: 82 });
    } else {
      pipeline = pipeline.jpeg({ quality: 82, mozjpeg: true });
      mimeType = "image/jpeg";
    }
    const out = await pipeline.toBuffer();
    // Chỉ dùng bản nén nếu thực sự nhẹ hơn — phòng trường hợp ảnh gốc đã tối ưu sẵn.
    return out.length < buffer.length ? { buffer: out, mimeType } : { buffer, mimeType };
  } catch {
    return { buffer, mimeType };
  }
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthed())) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, message: "Thiếu file" }, { status: 400 });
  }

  const isAllowed = ALLOWED_PREFIXES.some((p) => file.type.startsWith(p));
  if (!isAllowed) {
    return NextResponse.json({ ok: false, message: "Chỉ chấp nhận file ảnh hoặc video" }, { status: 400 });
  }

  const isVideo = file.type.startsWith("video/");
  const limit = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (file.size > limit) {
    return NextResponse.json(
      { ok: false, message: `File vượt quá ${Math.round(limit / (1024 * 1024))}MB` },
      { status: 400 },
    );
  }

  // Lưu thẳng vào Postgres (bảng `media`, cột `data` kiểu bytea) thay vì
  // Vercel Blob Storage — Vercel Blob (gói Hobby) đã vượt hạn mức "data
  // transfer" 10GB/tháng và bị khoá (store suspended) đến tận kỳ reset tiếp
  // theo, chặn luôn mọi lượt tải ảnh lên LẪN xem ảnh cũ trên web. Serving
  // ảnh qua route GET /api/media/[id] (đã có sẵn) tính vào băng thông hosting
  // chung của Vercel (giới hạn 100GB/tháng ở gói Hobby) thay vì hạn mức
  // Blob riêng đã bị dùng hết, nên không tốn thêm chi phí.
  let buffer: Buffer = Buffer.from(await file.arrayBuffer());
  let mimeType = file.type;
  if (!isVideo) {
    ({ buffer, mimeType } = await optimizeImage(buffer, mimeType));
  }

  const [row] = (await sql`
    INSERT INTO media (filename, mime_type, data, size_bytes)
    VALUES (${file.name}, ${mimeType}, ${buffer}, ${buffer.length})
    RETURNING id
  `) as { id: string }[];

  return NextResponse.json({
    ok: true,
    filename: file.name,
    url: `/api/media/${row.id}`,
  });
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdminAuthed())) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }
  const url = req.nextUrl.searchParams.get("url");
  if (!url) {
    return NextResponse.json({ ok: false, message: "Thiếu url" }, { status: 400 });
  }
  const id = url.split("/api/media/")[1];
  if (!id) {
    return NextResponse.json({ ok: false, message: "URL không hợp lệ" }, { status: 400 });
  }
  await sql`DELETE FROM media WHERE id = ${id}`;
  return NextResponse.json({ ok: true });
}
