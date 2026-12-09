import { ArrowUpRight, Compass, Mountain, ShieldCheck, Trees } from 'lucide-react';
import { DIFFICULTY_LEVELS, DIFFICULTY_META } from '../data/trailKnowledge';
import type { DifficultyLevel } from '../types/trail';

interface DifficultyGuideSectionProps {
  onSelectDifficultyAndScroll: (level: DifficultyLevel) => void;
}

function getGuideIcon(level: DifficultyLevel) {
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

const PREPARATION_CHECKLIST: Record<DifficultyLevel, string> = {
  學齡前: '建議攜帶輕便推車或背巾、替換衣物與防蚊液，並以 45 分鐘內短程折返為原則。',
  青少年: '建議穿著抓地力佳的運動鞋、攜帶 1 公升飲水與防風薄外套，搭配自然地質觀察。',
  壯年: '必備登山鞋、充足飲水（1.5–2L）、兩截式雨衣與行動糧，並留意午後山區霧氣變化。',
  老年: '建議攜帶雙登山杖輔助護膝、防滑健走鞋與保溫瓶，沿途多利用涼亭慢步調息。',
};

export function DifficultyGuideSection({
  onSelectDifficultyAndScroll,
}: DifficultyGuideSectionProps) {
  return (
    <section
      id="difficulty-guide"
      className="border-t border-[#E2DFD7] bg-white py-12"
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wider text-[#5A615B]">
            分齡難度分級基準
          </p>
          <h2 className="mt-2 font-serif text-2xl font-bold text-[#181A18] sm:text-3xl">
            為不同世代設計的步道評估系統
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#454B46]">
            相較於單純以海拔或公里數區分難度，本指南將階梯落差、路面防滑度、樹蔭遮蔽與沿線設施納入評估，劃分出學齡前、青少年、壯年與老年四個專屬分級。
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {DIFFICULTY_LEVELS.map((level, index) => {
            const meta = DIFFICULTY_META[level];
            const Icon = getGuideIcon(level);
            return (
              <div
                key={level}
                className="flex flex-col justify-between rounded-xl border border-[#E2DFD7] bg-[#F8F7F3] p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[#5A615B]">
                      0{index + 1}. {meta.ageRange}
                    </span>
                    <Icon
                      className={`h-4 w-4 ${meta.textClass}`}
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-bold text-[#181A18]">
                    {meta.level}級步道
                  </h3>
                  <p className="mt-2 text-xs font-medium text-[#1B4332]">
                    {meta.shortLabel}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#454B46]">
                    {meta.terrainSummary}
                  </p>
                  <p className="mt-3 border-t border-[#E2DFD7] pt-3 text-xs leading-relaxed text-[#5A615B]">
                    {PREPARATION_CHECKLIST[level]}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectDifficultyAndScroll(level)}
                  className="mt-5 inline-flex items-center justify-between rounded-lg border border-[#E2DFD7] bg-white px-3.5 py-2 text-xs font-medium text-[#181A18] transition-colors hover:border-[#1B4332] hover:text-[#1B4332] cursor-pointer"
                >
                  <span>查看{level}推薦步道</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
