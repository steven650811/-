import { Bookmark, Loader2, RefreshCw, Search, X } from 'lucide-react';
import { DIFFICULTY_LEVELS, REGIONS } from '../data/trailKnowledge';
import type { DifficultyLevel, RegionKey } from '../types/trail';

interface FilterBarProps {
  region: RegionKey | 'ALL';
  difficulty: DifficultyLevel | 'ALL';
  query: string;
  favoritesOnly: boolean;
  favoriteCount: number;
  totalFiltered: number;
  isSearchingCustom: boolean;
  isRefreshing: boolean;
  onRegionChange: (region: RegionKey | 'ALL') => void;
  onDifficultyChange: (difficulty: DifficultyLevel | 'ALL') => void;
  onQueryChange: (query: string) => void;
  onToggleFavoritesOnly: () => void;
  onSearchRemote: () => void;
  onRefreshAll: () => void;
  onResetFilters: () => void;
}

export function FilterBar({
  region,
  difficulty,
  query,
  favoritesOnly,
  favoriteCount,
  totalFiltered,
  isSearchingCustom,
  isRefreshing,
  onRegionChange,
  onDifficultyChange,
  onQueryChange,
  onToggleFavoritesOnly,
  onSearchRemote,
  onRefreshAll,
  onResetFilters,
}: FilterBarProps) {
  const hasActiveFilters =
    region !== 'ALL' ||
    difficulty !== 'ALL' ||
    query.trim().length > 0 ||
    favoritesOnly;

  return (
    <div className="rounded-xl border border-[#E2DFD7] bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Difficulty segmented control */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-[#5A615B]">
            依年齡與體能分級篩選
          </span>
          <div
            role="group"
            aria-label="難度分級"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EFECE6] p-1"
          >
            <button
              type="button"
              onClick={() => onDifficultyChange('ALL')}
              className={`rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                difficulty === 'ALL'
                  ? 'bg-white text-[#181A18] shadow-xs'
                  : 'text-[#5A615B] hover:text-[#181A18]'
              }`}
            >
              全部難度
            </button>
            {DIFFICULTY_LEVELS.map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => onDifficultyChange(level)}
                className={`rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  difficulty === level
                    ? 'bg-[#1B4332] text-white shadow-xs'
                    : 'text-[#5A615B] hover:text-[#181A18]'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {/* Region segmented control */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-[#5A615B]">
            北北基桃宜地區
          </span>
          <div
            role="group"
            aria-label="縣市地區"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EFECE6] p-1"
          >
            <button
              type="button"
              onClick={() => onRegionChange('ALL')}
              className={`rounded-md px-2.5 py-1.5 text-xs sm:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                region === 'ALL'
                  ? 'bg-white text-[#181A18] shadow-xs'
                  : 'text-[#5A615B] hover:text-[#181A18]'
              }`}
            >
              全區
            </button>
            {REGIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onRegionChange(item)}
                className={`rounded-md px-2.5 py-1.5 text-xs sm:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  region === item
                    ? 'bg-white text-[#181A18] shadow-xs'
                    : 'text-[#5A615B] hover:text-[#181A18]'
                }`}
              >
                {item.replace(/[市縣]/, '')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Search & action toolbar */}
      <div className="mt-4 flex flex-col gap-3 border-t border-[#E2DFD7] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchRemote();
          }}
          className="flex flex-1 items-center gap-2"
        >
          <div className="relative flex-1 max-w-md">
            <label htmlFor="trail-search-input" className="sr-only">
              搜尋步道名稱或關鍵字
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A615B]"
              aria-hidden="true"
            />
            <input
              id="trail-search-input"
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="搜尋步道名稱、地區或特色（例：象山、抹茶山、木棧）"
              className="h-10 w-full rounded-lg border border-[#E2DFD7] bg-[#F8F7F3] pl-9 pr-8 text-sm text-[#181A18] placeholder:text-[#7A817B] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
            {query.length > 0 && (
              <button
                type="button"
                aria-label="清除搜尋文字"
                onClick={() => onQueryChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#5A615B] hover:text-[#181A18] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={isSearchingCustom || query.trim().length === 0}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E2DFD7] bg-white px-3.5 text-xs sm:text-sm font-medium text-[#181A18] transition-colors hover:bg-[#F8F7F3] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isSearchingCustom && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            )}
            <span>搜尋地圖步道</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleFavoritesOnly}
            aria-pressed={favoritesOnly}
            className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              favoritesOnly
                ? 'border-[#1B4332] bg-[#1B4332] text-white'
                : 'border-[#E2DFD7] bg-white text-[#181A18] hover:bg-[#F8F7F3]'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>我的收藏</span>
            <span className="font-mono text-xs tabular-nums">({favoriteCount})</span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex h-10 items-center rounded-lg px-3 text-xs sm:text-sm font-medium text-[#5A615B] hover:text-[#181A18] whitespace-nowrap shrink-0 cursor-pointer"
            >
              重設篩選
            </button>
          )}

          <button
            type="button"
            onClick={onRefreshAll}
            disabled={isRefreshing}
            title="重新同步 Google 地圖步道圖資"
            aria-label="重新同步 Google 地圖步道圖資"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E2DFD7] bg-white px-3 text-xs font-medium text-[#5A615B] hover:text-[#181A18] hover:bg-[#F8F7F3] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">更新圖資</span>
          </button>

          <span className="ml-1 font-mono text-xs text-[#5A615B] tabular-nums whitespace-nowrap">
            共 {totalFiltered} 條
          </span>
        </div>
      </div>
    </div>
  );
}
