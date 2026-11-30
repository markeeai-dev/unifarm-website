// Applies db/schema.sql to the database at DATABASE_URL.
// Usage: node scripts/migrate.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import postgres from "postgres";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadEnvLocal() {
  const envPath = path.join(__dirname, "..", ".env.local");
  let raw;
  try {
    raw = readFileSync(envPath, "utf8");
  } catch {
    return; // không có .env.local (vd. chạy trong container) — dùng process.env
  }
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) process.env[key] = value;
  }
}

// Giống slugify() ở src/app/api/blogs/route.ts — bỏ dấu tiếng Việt + ký tự
// đặc biệt để dùng làm URL (/san-pham/[slug]).
function slugify(text) {
  return (
    text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/đ/g, "d")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "san-pham"
  );
}

// Sản phẩm tạo trước khi có cột `slug` sẽ có slug = '' — điền slug cho các
// dòng đó từ tên sản phẩm trước khi tạo unique index, nếu không unique index
// sẽ báo lỗi trùng ngay (nhiều dòng cùng slug ''). An toàn chạy lại nhiều lần:
// dòng đã có slug sẽ bị bỏ qua.
async function backfillProductSlugs(sql) {
  const empty = await sql`SELECT id, name FROM products WHERE slug = '' OR slug IS NULL ORDER BY created_at ASC`;
  if (empty.length === 0) return 0;

  const existing = await sql`SELECT slug FROM products WHERE slug != '' AND slug IS NOT NULL`;
  const used = new Set(existing.map((r) => r.slug));

  for (const row of empty) {
    const base = slugify(row.name || "san-pham");
    let candidate = base;
    let n = 2;
    while (used.has(candidate)) {
      candidate = `${base}-${n}`;
      n += 1;
    }
    used.add(candidate);
    await sql`UPDATE products SET slug = ${candidate} WHERE id = ${row.id}`;
  }
  return empty.length;
}

async function main() {
  loadEnvLocal();
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL not set (checked process.env and .env.local)");
  }

  const schema = readFileSync(path.join(__dirname, "..", "db", "schema.sql"), "utf8");

  // onnotice: schema.sql có nhiều "DROP ... IF EXISTS" → bỏ qua các NOTICE vô hại.
  const sql = postgres(databaseUrl, { ssl: "prefer", max: 1, onnotice: () => {} });
  try {
    // unsafe() không có tham số → giao thức query đơn giản, chạy được nhiều câu lệnh một lượt.
    await sql.unsafe(schema);
    console.log("Schema applied successfully.");

    const filled = await backfillProductSlugs(sql);
    if (filled > 0) console.log(`Backfilled slug for ${filled} existing product(s).`);

    await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_products_slug ON products(slug)`;
    console.log("Product slug unique index ensured.");
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
