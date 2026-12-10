import { Mascot } from "@/components/mascot";

interface HeroBannerProps {
  scopeName?: string;
}

export function HeroBanner({ scopeName = "전체" }: HeroBannerProps) {
  const isLongScope = scopeName.length >= 12;

  return (
    <div className="relative mt-4 flex min-h-40 w-full items-center overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-r from-[#DCE9FB] via-[#E8F1FD] to-[#D6E6FA] py-6">
      {/* 배경 물결 SVG (모서리 클리핑) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
        <svg
          viewBox="0 0 1200 160"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 h-24 w-full"
          aria-hidden="true"
        >
          <path
            d="M0,96 C220,40 420,130 680,82 C900,42 1060,96 1200,68 L1200,160 L0,160 Z"
            fill="white"
            fillOpacity="0.35"
          />
          <path
            d="M0,118 C260,72 520,142 820,96 C1000,68 1120,112 1200,98 L1200,160 L0,160 Z"
            fill="white"
            fillOpacity="0.45"
          />
        </svg>
      </div>

      {/* 왼쪽 슬로건 (캐릭터 영역과 겹치지 않도록 오른쪽 여백 확보) */}
      <div className="relative z-10 w-full pl-6 pr-36 md:pl-20 md:pr-64">
        <div className="relative inline-block max-w-full">
          {/* 슬로건 오른쪽 끝 위 강조선 3개 */}
          <svg
            viewBox="0 0 28 24"
            className="pointer-events-none absolute -top-4 -right-6 h-6 w-7"
            fill="none"
            aria-hidden="true"
          >
            <line
              x1="4"
              y1="14"
              x2="10"
              y2="4"
              stroke="#1E3A8A"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <line
              x1="12"
              y1="16"
              x2="21"
              y2="8"
              stroke="#F5C04A"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <line
              x1="15"
              y1="21"
              x2="25"
              y2="18"
              stroke="#1E3A8A"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>

          <h1
            className={`font-extrabold leading-snug tracking-tight text-[#1E3A8A] ${
              isLongScope ? "text-xl md:text-3xl" : "text-2xl md:text-4xl"
            }`}
          >
            횃불이와 함께 보는{" "}
            <span className="relative inline-block text-[#2563EB]">
              {scopeName}
              <svg
                viewBox="0 0 200 14"
                preserveAspectRatio="none"
                className="pointer-events-none absolute -bottom-1.5 left-0 h-3 w-full"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M3 9 C55 2, 145 3, 197 10"
                  stroke="#7DB8F0"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </svg>
            </span>{" "}
            강의 현황
          </h1>
        </div>
      </div>

      {/* 오른쪽 마스코트 (배너 안에 자연스럽게 배치) */}
      <div className="pointer-events-none absolute right-4 bottom-0 z-10 select-none md:right-12">
        <Mascot size={140} variant="full" />
      </div>
    </div>
  );
}
