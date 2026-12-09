import { Bookmark, Compass, Mountain, ShieldCheck, Trees } from 'lucide-react';
import { DIFFICULTY_META } from '../data/trailKnowledge';
import type { DifficultyLevel, ResolvedTrail } from '../types/trail';
import { formatDuration } from '../utils/trailLogic';

interface TrailListProps {
  trails: ResolvedTrail[];
  selectedTrailId: string | null;
  favoriteIds: string[];
  isLoading: boolean;
  error: string | null;
  onSelectTrail: (trail: ResolvedTrail) => void;
  onToggleFavorite: (trailId: string) => void;
  onResetFilters: () => void;
  onRetryLoad: () => void;
}

function DifficultyIcon({ level }: { level: DifficultyLevel }) {
  switch (level) {
    case '學齡前':
      return <Trees className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case '青少年':
      return <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case '壯年':
      return <Mountain className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case '老年':
      return <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
}

export function TrailList({
  trails,
  selectedTrailId,
  favoriteIds,
  isLoading,
  error,
  onSelectTrail,
  onToggleFavorite,
  onResetFilters,
  onRetryLoad,
}: TrailListProps) {
  const favSet = new Set(favoriteIds);

  if (isLoading && trails.length === 0) {
    return (
      <div className="space-y-3" aria-label="步道載入中">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="animate-pulse rounded-xl border border-[#E2DFD7] bg-white p-4"
          >
            <div className="h-3 w-28 rounded bg-[#EFECE6]" />
            <div className="mt-2.5 h-5 w-48 rounded bg-[#EFECE6]" />
            <div className="mt-2 h-3.5 w-full rounded bg-[#EFECE6]" />
            <div className="mt-3 h-3 w-40 rounded bg-[#EFECE6]" />
          </div>
        ))}
      </div>
    );
  }

  if (error && trails.length === 0) {
    return (
      <div className="rounded-xl border border-[#E2DFD7] bg-white p-6 text-center">
        <p className="text-sm font-medium text-[#181A18]">{error}</p>
        <button
          type="button"
          onClick={onRetryLoad}
          className="mt-4 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143326] cursor-pointer"
        >
          重新載入步道資料
        </button>
      </div>
    );
  }

  if (trails.length === 0) {
    return (
      <div className="rounded-xl border border-[#E2DFD7] bg-white p-8 text-center">
        <p className="font-serif text-base font-semibold text-[#181A18]">
          目前篩選條件下沒有符合的步道
        </p>
        <p className="mt-1.5 text-sm text-[#5A615B]">
          請嘗試切換其他縣市、調整分齡難度，或清除搜尋關鍵字。
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-4 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143326] cursor-pointer"
        >
          重設所有篩選
        </button>
      </div>
    );
  }

  return (
    <div
      className="space-y-3 lg:max-h-[920px] lg:overflow-y-auto lg:pr-1"
      data-testid="trail-list"
    >
      {trails.map((trail) => {
        const meta = DIFFICULTY_META[trail.difficulty];
        const isSelected = selectedTrailId === trail.id;
        const isFav = favSet.has(trail.id);

        return (
          <article
            key={trail.id}
            className={`relative rounded-xl border transition-colors duration-150 ${
              isSelected
                ? 'border-[#1B4332] bg-white shadow-xs'
                : 'border-[#E2DFD7] bg-white hover:border-[#BDB8AC]'
            }`}
          >
            <div className="flex items-start justify-between gap-3 p-4">
              <button
                type="button"
                onClick={() => onSelectTrail(trail)}
                className="min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
              >
                {/* Unboxed inline metadata row (Zero-Pill Discipline) */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${meta.textClass}`}
                  >
                    <DifficultyIcon level={trail.difficulty} />
                    <span>{trail.difficulty}</span>
                  </span>
                  <span className="text-[#BDB8AC]" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-medium text-[#5A615B]">
                    {trail.region}
                  </span>
                  {trail.rating != null && (
                    <>
                      <span className="text-[#BDB8AC]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono text-[#5A615B] tabular-nums">
                        ★ {trail.rating.toFixed(1)}
                      </span>
                    </>
                  )}
                </div>

                <h3 className="mt-1.5 font-serif text-base font-bold text-[#181A18] truncate">
                  {trail.name}
                </h3>

                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#454B46]">
                  {trail.summary}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-[#5A615B] tabular-nums">
                  <span>{trail.distanceKm.toFixed(1)} km</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDuration(trail.durationMin)}</span>
                  <span aria-hidden="true">·</span>
                  <span>爬升 {trail.elevationGainM}m</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(trail.id)}
                aria-label={isFav ? `取消收藏 ${trail.name}` : `收藏 ${trail.name}`}
                aria-pressed={isFav}
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                  isFav
                    ? 'border-[#1B4332] bg-[#1B4332]/10 text-[#1B4332]'
                    : 'border-[#E2DFD7] bg-[#F8F7F3] text-[#5A615B] hover:text-[#181A18]'
                }`}
              >
                <Bookmark
                  className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
