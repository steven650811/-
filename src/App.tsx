import { useCallback, useEffect, useMemo, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { List, Map as MapIcon } from 'lucide-react';
import { DifficultyGuideSection } from './components/DifficultyGuideSection';
import { FilterBar } from './components/FilterBar';
import { HeaderNav } from './components/HeaderNav';
import { HeroSection } from './components/HeroSection';
import { TrailDetailWeatherPanel } from './components/TrailDetailWeatherPanel';
import { TrailList } from './components/TrailList';
import { TrailMap } from './components/TrailMap';
import { useTrailsDirectory } from './hooks/useTrailsDirectory';
import type { DifficultyLevel, RegionKey, ResolvedTrail } from './types/trail';
import { countByDifficulty, filterTrails } from './utils/trailLogic';

const FAVORITES_STORAGE_KEY = 'tw_northern_trails_favorites_v1';

function readStoredFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function TrailsWorkspace({ apiKey }: { apiKey: string }) {
  const {
    trails,
    isLoading,
    isSearchingCustom,
    error,
    searchMessage,
    clearSearchMessage,
    reloadTrails,
    searchCustomTrail,
  } = useTrailsDirectory();

  const [region, setRegion] = useState<RegionKey | 'ALL'>('ALL');
  const [difficulty, setDifficulty] = useState<DifficultyLevel | 'ALL'>('ALL');
  const [query, setQuery] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    readStoredFavorites()
  );
  const [selectedTrailId, setSelectedTrailId] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<'list' | 'map'>('list');

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage write errors
    }
  }, [favoriteIds]);

  const difficultyCounts = useMemo(() => countByDifficulty(trails), [trails]);

  const filteredTrails = useMemo(
    () =>
      filterTrails(trails, {
        region,
        difficulty,
        query,
        favoritesOnly,
        favoriteIds,
      }),
    [trails, region, difficulty, query, favoritesOnly, favoriteIds]
  );

  // Keep selectedTrail synced with filtered trails
  const selectedTrail: ResolvedTrail | null = useMemo(() => {
    if (filteredTrails.length === 0) return null;
    const match = filteredTrails.find((t) => t.id === selectedTrailId);
    return match ?? filteredTrails[0];
  }, [filteredTrails, selectedTrailId]);

  const handleToggleFavorite = useCallback((trailId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(trailId)
        ? prev.filter((id) => id !== trailId)
        : [...prev, trailId]
    );
  }, []);

  const handleResetFilters = useCallback(() => {
    setRegion('ALL');
    setDifficulty('ALL');
    setQuery('');
    setFavoritesOnly(false);
    clearSearchMessage();
  }, [clearSearchMessage]);

  const handleSelectDifficultyAndScroll = useCallback(
    (level: DifficultyLevel) => {
      setDifficulty((prev) => (prev === level ? 'ALL' : level));
      setFavoritesOnly(false);
      document.getElementById('explorer')?.scrollIntoView({ behavior: 'smooth' });
    },
    []
  );

  const handleSelectRecommended = useCallback(() => {
    setRegion('ALL');
    setDifficulty('ALL');
    setQuery('');
    setFavoritesOnly(false);
    if (trails.length > 0) {
      const top = trails[0];
      setSelectedTrailId(top.id);
    }
    document.getElementById('explorer')?.scrollIntoView({ behavior: 'smooth' });
  }, [trails]);

  const handleJumpSaved = useCallback(() => {
    setFavoritesOnly(true);
    document.getElementById('explorer')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const handleSearchRemote = useCallback(async () => {
    const found = await searchCustomTrail(query);
    if (found) {
      setRegion('ALL');
      setDifficulty('ALL');
      setFavoritesOnly(false);
      setSelectedTrailId(found.id);
    }
  }, [query, searchCustomTrail]);

  return (
    <div className="min-h-screen bg-[#F8F7F3] text-[#181A18]">
      <HeaderNav
        onSelectRecommended={handleSelectRecommended}
        onJumpSaved={handleJumpSaved}
      />

      <main>
        <HeroSection
          difficultyCounts={difficultyCounts}
          activeDifficulty={difficulty}
          onSelectDifficulty={handleSelectDifficultyAndScroll}
        />

        <section
          id="explorer"
          className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8"
        >
          <FilterBar
            region={region}
            difficulty={difficulty}
            query={query}
            favoritesOnly={favoritesOnly}
            favoriteCount={favoriteIds.length}
            totalFiltered={filteredTrails.length}
            isSearchingCustom={isSearchingCustom}
            isRefreshing={isLoading}
            onRegionChange={setRegion}
            onDifficultyChange={setDifficulty}
            onQueryChange={(val) => {
              setQuery(val);
              if (searchMessage) clearSearchMessage();
            }}
            onToggleFavoritesOnly={() => setFavoritesOnly((prev) => !prev)}
            onSearchRemote={() => void handleSearchRemote()}
            onRefreshAll={() => void reloadTrails()}
            onResetFilters={handleResetFilters}
          />

          {searchMessage && (
            <div
              role="status"
              className="mt-3 rounded-lg border border-[#E2DFD7] bg-white px-4 py-2.5 text-xs text-[#454B46]"
            >
              {searchMessage}
            </div>
          )}

          {/* Mobile view switcher */}
          <div className="mt-4 flex items-center gap-1 rounded-lg bg-[#EFECE6] p-1 lg:hidden">
            <button
              type="button"
              onClick={() => setMobilePane('list')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium cursor-pointer ${
                mobilePane === 'list'
                  ? 'bg-white text-[#181A18] shadow-xs'
                  : 'text-[#5A615B]'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>步道列表 ({filteredTrails.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('map')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium cursor-pointer ${
                mobilePane === 'map'
                  ? 'bg-white text-[#181A18] shadow-xs'
                  : 'text-[#5A615B]'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>互動地圖</span>
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* Left Column: Trail Directory */}
            <div
              className={`lg:col-span-5 ${
                mobilePane === 'list' ? 'block' : 'hidden lg:block'
              }`}
            >
              <TrailList
                trails={filteredTrails}
                selectedTrailId={selectedTrail?.id ?? null}
                favoriteIds={favoriteIds}
                isLoading={isLoading}
                error={error}
                onSelectTrail={(t) => setSelectedTrailId(t.id)}
                onToggleFavorite={handleToggleFavorite}
                onResetFilters={handleResetFilters}
                onRetryLoad={() => void reloadTrails()}
              />
            </div>

            {/* Right Column: Interactive Map + Selected Trail Detail & Live Weather */}
            <div className="space-y-6 lg:col-span-7">
              <div
                className={
                  mobilePane === 'map' ? 'block' : 'hidden lg:block'
                }
              >
                <TrailMap
                  trails={filteredTrails}
                  selectedTrail={selectedTrail}
                  activeRegion={region}
                  onSelectTrail={(t) => setSelectedTrailId(t.id)}
                />
              </div>

              <TrailDetailWeatherPanel
                trail={selectedTrail}
                apiKey={apiKey}
                isFavorite={
                  selectedTrail ? favoriteIds.includes(selectedTrail.id) : false
                }
                onToggleFavorite={handleToggleFavorite}
              />
            </div>
          </div>
        </section>

        <DifficultyGuideSection
          onSelectDifficultyAndScroll={handleSelectDifficultyAndScroll}
        />
      </main>

      <footer className="border-t border-[#E2DFD7] bg-[#F8F7F3] py-6">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-2 px-4 text-xs text-[#5A615B] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>北北基桃宜步道誌 — 台北 · 新北 · 基隆 · 桃園 · 宜蘭分齡健行指南</p>
          <p>圖資座標與即時氣象資料由 Google Maps Platform 提供</p>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '';
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const handler = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  return (
    <>
      {quotaExceeded && (
        <div
          role="alert"
          className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
        >
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <APIProvider
        apiKey={apiKey}
        language="zh-TW"
        region="TW"
        libraries={['places', 'marker']}
      >
        <TrailsWorkspace apiKey={apiKey} />
      </APIProvider>
    </>
  );
}
