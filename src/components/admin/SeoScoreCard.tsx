"use client";

import { useMemo } from "react";
import { Search, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { computeSeoScore, type SeoCheckStatus } from "@/lib/seo-score";
import { Card, Field, inputClass } from "@/components/admin/ui";

const STATUS_ICON: Record<SeoCheckStatus, typeof CheckCircle2> = {
  good: CheckCircle2,
  ok: AlertTriangle,
  bad: XCircle,
};
const STATUS_COLOR: Record<SeoCheckStatus, string> = {
  good: "#006400",
  ok: "#b45309",
  bad: "#dc2626",
};
const GRADE_LABEL: Record<SeoCheckStatus, string> = {
  good: "Tốt",
  ok: "Cần cải thiện",
  bad: "Kém",
};

export function SeoScoreCard({
  title,
  excerpt,
  content,
  focusKeyword,
  onFocusKeywordChange,
}: {
  title: string;
  excerpt: string;
  content: string;
  focusKeyword: string;
  onFocusKeywordChange: (value: string) => void;
}) {
  const result = useMemo(
    () => computeSeoScore({ title, excerpt, content, focusKeyword }),
    [title, excerpt, content, focusKeyword]
  );

  return (
    <Card
      icon={<Search size={18} strokeWidth={2} />}
      title="Chấm điểm SEO"
      hint="Nhập từ khoá chính để xem gợi ý tối ưu bài viết, giống Yoast SEO bên WordPress. Từ khoá này chỉ dùng để phân tích, không được lưu vào bài viết."
    >
      <Field label="Từ khoá chính (SEO)">
        <input
          value={focusKeyword}
          onChange={(e) => onFocusKeywordChange(e.target.value)}
          placeholder="VD: chuối cấy mô xuất khẩu"
          className={inputClass}
        />
      </Field>

      {focusKeyword.trim() ? (
        <div>
          <div className="mb-4 flex items-center gap-3">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-base font-black text-white"
              style={{ background: STATUS_COLOR[result.grade] }}
            >
              {result.score}
            </div>
            <div>
              <p className="text-sm font-bold" style={{ color: STATUS_COLOR[result.grade] }}>
                {GRADE_LABEL[result.grade]}
              </p>
              <p className="text-xs text-gray-400">Điểm SEO dựa trên từ khoá đã nhập</p>
            </div>
          </div>
          <ul className="space-y-2.5">
            {result.checks.map((check) => {
              const Icon = STATUS_ICON[check.status];
              return (
                <li key={check.id} className="flex items-start gap-2.5 text-[13px]">
                  <Icon size={16} className="mt-0.5 shrink-0" style={{ color: STATUS_COLOR[check.status] }} />
                  <div>
                    <p className="font-semibold text-gray-700">{check.label}</p>
                    <p className="text-gray-400">{check.message}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-gray-400">Nhập từ khoá chính ở trên để xem điểm SEO.</p>
      )}
    </Card>
  );
}
