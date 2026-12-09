import { ArrowDown, Compass, Mountain, ShieldCheck, Trees } from 'lucide-react';
import {
  DIFFICULTY_LEVELS,
  DIFFICULTY_META,
  HERO_IMAGE_URL,
} from '../data/trailKnowledge';
import type { DifficultyLevel } from '../types/trail';

interface HeroSectionProps {
  difficultyCounts: Record<DifficultyLevel, number>;
  activeDifficulty: DifficultyLevel | 'ALL';
  onSelectDifficulty: (level: DifficultyLevel) => void;
}

function getTierIcon(level: DifficultyLevel) {
  switch (level) {
    case '學齡前':
      return Trees;
    case '青少年':
      return Compass;
    case '壯年':
      return Mountain;
    case '老年':
      return ShieldCheck;
  }
}

export function HeroSection({
  difficultyCounts,
  activeDifficulty,
  onSelectDifficulty,
}: HeroSectionProps) {
  return (
    <section
      id="top"
      className="border-b border-[#E2DFD7] bg-[#F8F7F3] pt-6 pb-8 lg:pt-8 lg:pb-10"
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between lg:col-span-6 py-2">
            <div>
              <p className="text-xs font-medium tracking-wider text-[#5A615B]">
                台北市 · 新北市 · 基隆市 · 桃園市 · 宜蘭縣
              </p>
              <h1
                className="mt-3 font-serif text-3xl font-bold leading-[1.2] tracking-tight text-[#181A18] sm:text-4xl lg:text-[2.75rem]"
                style={{ textWrap: 'balance' }}
              >
                依年齡體能挑選山徑，看見北台灣四季步道的即時風景
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#454B46]">
                彙整北北基桃宜五大生活圈登山與親山步道，依據學齡前、青少年、壯年與老年四個階段的坡度與路面特性精準分級，整合 Google 地圖座標與即時氣象觀測，出發前就能掌握山區雨勢與體感溫度。
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <a
                href="#explorer"
                className="inline-flex items-center gap-2 rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#143326] whitespace-nowrap shrink-0"
              >
                <span>瀏覽分級步道</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#difficulty-guide"
                className="inline-flex items-center px-2 py-2 text-sm font-medium text-[#1B4332] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                了解分齡難度標準
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-[#E2DFD7] bg-[#E8E5DC] sm:h-72 lg:h-full lg:min-h-[300px]">
              <img
                src={HERO_IMAGE_URL}
                alt="北台灣山嵐與木棧步道景觀"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                <p className="text-xs font-medium text-white/85">
                  北台灣稜線與森林木棧 · 圖資與即時氣象同步更新
                </p>
                <p className="mt-1 font-serif text-base font-semibold">
                  從城市水岸木棧到雲霧稜線古道
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column age-difficulty overview strip */}
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {DIFFICULTY_LEVELS.map((level) => {
            const meta = DIFFICULTY_META[level];
            const Icon = getTierIcon(level);
            const isSelected = activeDifficulty === level;
            const count = difficultyCounts[level] ?? 0;

            return (
              <button
                key={level}
                type="button"
                onClick={() => onSelectDifficulty(level)}
                className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] ${
                  isSelected
                    ? 'border-[#1B4332] bg-white shadow-xs'
                    : 'border-[#E2DFD7] bg-white/80 hover:border-[#BDB8AC] hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-sm font-semibold ${meta.textClass}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="whitespace-nowrap">{meta.level}</span>
                  </span>
                  <span className="font-mono text-xs text-[#5A615B] tabular-nums whitespace-nowrap">
                    {count} 條路線
                  </span>
                </div>
                <p className="mt-2 text-xs font-medium text-[#181A18]">
                  {meta.ageRange}
                </p>
                <p className="mt-1 text-xs text-[#5A615B]">
                  {meta.shortLabel}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
