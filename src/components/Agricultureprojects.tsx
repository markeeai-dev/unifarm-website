"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import {
  Microscope,
  Sprout,
  Users2,
  Factory,
  Settings2,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Nội dung 5 mảng hoạt động — thay ảnh bằng ảnh thật của bạn ở đây   */
/* ------------------------------------------------------------------ */

type Project = {
  title: string;
  description: string;
  image: string;
  icon: LucideIcon;
};

const projects: Project[] = [
  {
    title: "Nghiên Cứu & Sản Xuất Giống",
    description:
      "Nghiên cứu, tuyển chọn, nhân giống và cung ứng các giống cây trồng có giá trị, phù hợp với điều kiện sản xuất và nhu cầu thị trường.",
    image: "/images/UNIFARM/ptn.jpg",
    icon: Microscope,
  },
  {
    title: "Canh Tác Bền Vững Trên Quy Mô Lớn",
    description:
      "Phát triển và vận hành các vùng sản xuất quy mô lớn, ứng dụng công nghệ và quy trình canh tác bền vững để tạo ra sản phẩm ổn định về năng suất, chất lượng và tiêu chuẩn.",
    image: "/images/UNIFARM/UNIFARM/hinh-chinh/vuon1.jpg",
    icon: Sprout,
  },
  {
    title: "Chuyển Giao Công Nghệ & Liên Kết Sản Xuất",
    description:
      "Chuyển giao giống, công nghệ, quy trình và tiêu chuẩn đã được kiểm chứng; đồng hành cùng nông dân, hợp tác xã và doanh nghiệp để mở rộng sản xuất.",
    image: "/images/UNIFARM/UNIFARM/hinh-chinh/DSC_9897.jpg",
    icon: Users2,
  },
  {
    title: "Chế Biến",
    description:
      "Phát triển các giải pháp sau thu hoạch, bảo quản và chế biến nhằm giảm tổn thất, nâng cao chất lượng và gia tăng giá trị nông sản.",
    image: "/images/UNIFARM/UNIFARM/hinh-chinh/chuoi-tuoi.jpg",
    icon: Factory,
  },
  {
    title: "Phát Triển Thị Trường",
    description:
      "Kết nối sản phẩm với khách hàng và thị trường trong nước, quốc tế; đồng thời đưa nhu cầu và phản hồi của thị trường trở lại định hướng giống, sản phẩm và sản xuất.",
    image: "/images/UNIFARM/nha-kinh.jpg",
    icon: Settings2,
  },
];

/* ------------------------------------------------------------------ */
/*  Hook: phát hiện phần tử xuất hiện trong khung nhìn khi cuộn        */
/* ------------------------------------------------------------------ */

function useInView<T extends HTMLElement>(threshold = 0.05) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      {
        threshold,
      },
    );

    observer.observe(el);

    return () => observer.disconnect();
  }, [threshold]);

  return { ref, inView };
}

/* ------------------------------------------------------------------ */
/*  Card component                                                    */
/* ------------------------------------------------------------------ */


function ProjectCard({
  project,
  index,
  size,
  inView,
}: {
  project: Project;
  index: number;
  size: "lg" | "sm";
  inView: boolean;
}) {
  const { t } = useLanguage();
  const Icon = project.icon;

  // Card 1, 2: nhỏ → lớn
  // Card 3, 5: lớn → nhỏ
  // Card 4: nhỏ → lớn
  const initialScale =
    index <= 1
      ? 0.72
      : index === 3
        ? 0.72
        : 1.08;

  return (
    <div
      className={[
        "group relative overflow-hidden rounded-xl",
        "shadow-[0_10px_30px_-15px_rgba(0,100,0,0.35)]",
        "will-change-transform",
        "transition-[opacity,transform]",
        "ease-[cubic-bezier(0.22,1,0.36,1)]",
        size === "lg"
          ? "h-[360px] sm:h-[400px] md:h-[440px]"
          : "h-[300px] sm:h-[340px] md:h-[380px]",
      ].join(" ")}
      style={{
        opacity: inView ? 1 : 0,
        transform: `
          translateY(${inView ? 0 : 35}px)
          scale(${inView ? 1 : initialScale})
        `,
        transitionDuration: "4000ms",
      }}
    >
      {/* Ảnh nền */}
      <div
        className="card-image absolute inset-0"
        style={{
          backgroundImage: `url(${project.image})`,
        }}
      />

      {/* Gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-transparent" />

      {/* Vệt sáng */}
      <div className="light-sweep pointer-events-none absolute inset-0 overflow-hidden">
        <span className="sweep-bar" />
      </div>

      {/* Icon */}
      <div className="absolute left-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-lg bg-[#fffacd]/95 text-[#006400] shadow-sm ring-1 ring-black/5 md:left-5 md:top-5">
        <Icon className="h-5 w-5" strokeWidth={2} />
      </div>

      {/* Nội dung */}
      <div className="absolute inset-x-4 bottom-4 z-10 rounded-xl bg-white/95 p-5 shadow-lg backdrop-blur-sm md:inset-x-5 md:bottom-5 md:p-6">
        <div className="flex items-start justify-between gap-3">
          <h3 className="uppercase text-lg font-bold leading-snug text-[#006400] md:text-xl">
            {t(project.title)}
          </h3>

          <Link
            href="/du-an-hop-tac#hop-tac"
            aria-label={t("Liên hệ hợp tác cùng Unifarm")}
            className="arrow-badge relative z-20 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#87cefa]/40 text-[#006400] transition-transform duration-500 ease-out group-hover:rotate-[135deg] group-hover:bg-[#fffacd] md:h-10 md:w-10"
          >
            <ArrowUpRight
              className="h-5 w-5"
              strokeWidth={2.5}
            />
          </Link>
        </div>

        <div className="reveal grid overflow-hidden transition-all duration-500 ease-out">
          <p className="reveal-inner text-sm leading-relaxed text-[#006400]/75">
            {t(project.description)}
          </p>

          <Link
            href="/du-an-hop-tac#hop-tac"
            className="relative z-20 mt-3 inline-flex w-fit items-center gap-1 text-sm font-semibold text-[#006400] opacity-0 transition-opacity duration-500 [transition-delay:150ms] group-hover:opacity-100"
          >
            {t("Khám phá")}
            <ArrowUpRight
              className="h-4 w-4"
              strokeWidth={2.5}
            />
          </Link>
        </div>
      </div>

      <style jsx>{`
        .card-image {
          background-size: cover;
          background-position: center;
          animation: breathe 9s ease-in-out infinite;
          transition: transform 1.1s ease;
          transform-origin: center;
        }

        .group:hover .card-image {
          animation-play-state: paused;
          transform: scale(1.14);
        }

        @keyframes breathe {
          0%,
          100% {
            transform: scale(1);
          }

          50% {
            transform: scale(1.06);
          }
        }

        .sweep-bar {
          position: absolute;
          top: 0;
          left: -35%;
          width: 25%;
          height: 100%;
          transform: skewX(-15deg) translateX(-120%);

          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.55),
            transparent
          );

          transition: transform 0.9s ease;
        }

        .group:hover .sweep-bar {
          transform: skewX(-15deg) translateX(560%);
        }

        .reveal {
          grid-template-rows: 0fr;
          margin-top: 0;
        }

        .group:hover .reveal {
          grid-template-rows: 1fr;
          margin-top: 0.75rem;
        }

        .reveal-inner {
          min-height: 0;
          overflow: hidden;
        }

        @media (prefers-reduced-motion: reduce) {
          .card-image {
            animation: none;
          }

          .group:hover .card-image {
            transform: none;
          }
        }
      `}</style>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Thẻ dùng riêng cho carousel mobile — thiết bị cảm ứng không có      */
/*  trạng thái hover nên bản desktop (mô tả chỉ hiện khi group-hover)   */
/*  sẽ khiến mô tả GẦN NHƯ KHÔNG BAO GIỜ hiện ra trên điện thoại. Thẻ   */
/*  mobile hiện mô tả sẵn luôn, dạng ảnh trên/nội dung dưới quen thuộc  */
/*  với app thay vì overlay toàn ảnh.                                  */
/* ------------------------------------------------------------------ */

function MobileProjectCard({ project }: { project: Project }) {
  const { t } = useLanguage();
  const Icon = project.icon;
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-[0_10px_30px_-15px_rgba(0,100,0,0.35)]">
      <div
        className="relative aspect-[4/3] w-full bg-cover bg-center"
        style={{ backgroundImage: `url(${project.image})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
        <div className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[#fffacd]/95 text-[#006400] shadow-sm ring-1 ring-black/5">
          <Icon className="h-4.5 w-4.5" strokeWidth={2} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="uppercase text-[15px] font-bold leading-snug text-[#006400]">
          {t(project.title)}
        </h3>
        <p className="mt-2 flex-1 text-[13px] leading-relaxed text-[#06301B]/65">
          {t(project.description)}
        </p>
        <Link
          href="/du-an-hop-tac#hop-tac"
          className="mt-3 inline-flex w-fit items-center gap-1 text-sm font-semibold text-[#006400]"
        >
          {t("Khám phá")}
          <ArrowUpRight className="h-4 w-4" strokeWidth={2.5} />
        </Link>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Section chính                                                     */
/* ------------------------------------------------------------------ */

export default function AgricultureProjects() {
     const { t } = useLanguage();
     const backgroundImage = "/images/nen_vang.jpg";
    const { ref: headerRef, inView: headerInView } =
  useInView<HTMLDivElement>(0.05);
const { ref: topRef, inView: topInView } =
  useInView<HTMLDivElement>(0.05);

const { ref: bottomRef, inView: bottomInView } =
  useInView<HTMLDivElement>(0.05);
  return (
    <section data-section="agriculture-projects"
        className="relative overflow-hidden py-16 sm:py-20 md:py-28"
        style={{
            backgroundImage: `url(${backgroundImage})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundAttachment: "scroll",
        }}
        >
      {/* điểm nhấn màu nền mềm mại phía sau */}
      <div className="pointer-events-none absolute -left-32 top-10 h-72 w-72 bg-[#87cefa]/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 bg-[#fffacd]/50 blur-3xl" />

      <div className="relative mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-8">
        {/* header */}
        <div
            ref={headerRef}
            className={[
                "mb-10 flex flex-col gap-6 md:mb-14 md:flex-row md:items-end md:justify-between",
                "transition-all duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
                headerInView
                ? "translate-y-0 opacity-100"
                : "translate-y-10 opacity-0",
            ].join(" ")}
            >
          <div>
            <span
                className={[
                    "mb-4 inline-flex items-center border border-[#006400]/15 bg-[#fffacd] px-4 py-1.5 text-sm font-medium text-[#006400]",
                    "transition-all duration-700 ease-out",
                    headerInView
                    ? "translate-y-0 opacity-100"
                    : "translate-y-5 opacity-0",
                ].join(" ")}
                >
                {t("Lĩnh Vực Hoạt Động")}
                </span>
            <h2
                className={[
                    "uppercase max-w-xl text-3xl font-extrabold leading-[1.15] text-[#006400] sm:text-4xl md:text-4xl",
                    "transition-all duration-[1100ms] delay-150 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    headerInView
                    ? "translate-y-0 opacity-100 scale-100"
                    : "translate-y-8 opacity-0 scale-[0.96]",
                ].join(" ")}
                >
                {t("Hệ Sinh Thái Nông Nghiệp")}
                <br className="hidden sm:block" /> {t("Công Nghệ Cao")}
                </h2>
          </div>
          <p
            className={[
                "max-w-sm text-sm leading-relaxed text-[#006400]/70 md:text-right md:text-[18px]",
                "transition-all duration-[1200ms] delay-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                headerInView
                ? "translate-x-0 opacity-100"
                : "translate-x-10 opacity-0",
            ].join(" ")}
            >
            {t("Các lĩnh vực hoạt động của Unifarm được kết nối trong một chuỗi khép kín, cùng hướng đến việc tạo ra những sản phẩm tốt hơn và nhiều giá trị hơn từ nông nghiệp.")}
            </p>
        </div>

        {/* Mobile — carousel vuốt ngang gộp cả 5 mảng hoạt động. Thẻ desktop
            chỉ hiện mô tả khi hover nên trên cảm ứng gần như vô dụng — thẻ
            mobile hiện mô tả sẵn, dạng ảnh/nội dung quen thuộc hơn là overlay
            toàn ảnh phải chạm-giữ mới thấy chữ. */}
        <div className="[scrollbar-width:none] -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-1 sm:hidden [&::-webkit-scrollbar]:hidden">
          {projects.map((project) => (
            <div key={project.title} className="w-[80%] max-w-[300px] shrink-0 snap-start">
              <MobileProjectCard project={project} />
            </div>
          ))}
          <div className="w-px shrink-0" aria-hidden />
        </div>

        {/* hàng trên: 2 card lớn */}
        <div
            ref={topRef}
            className="mb-5 hidden gap-5 sm:grid sm:grid-cols-2 md:mb-6 md:gap-6"
            >
            {projects.slice(0, 2).map((project, i) => (
                <ProjectCard
                key={project.title}
                project={project}
                index={i}
                size="lg"
                inView={topInView}
                />
            ))}
            </div>

        {/* hàng dưới: 3 card đều nhau */}
        <div
            ref={bottomRef}
            className="hidden gap-5 sm:grid sm:grid-cols-2 md:gap-6 lg:grid-cols-3"
            >
            {projects.slice(2).map((project, i) => (
                <ProjectCard
                key={project.title}
                project={project}
                index={i + 2}
                size="sm"
                inView={bottomInView}
                />
            ))}
            </div>
      </div>
    </section>
  );
}