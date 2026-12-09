/// <reference types="google.maps" />
import { useCallback, useEffect, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useAdvancedMarkerRef,
  useApiIsLoaded,
  useApiLoadingStatus,
  APILoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  DIFFICULTY_LEVELS,
  DIFFICULTY_META,
  REGIONS,
  REGION_VIEWPORTS,
} from '../data/trailKnowledge';
import type { DifficultyLevel, RegionKey, ResolvedTrail } from '../types/trail';

interface TrailMapProps {
  trails: ResolvedTrail[];
  selectedTrail: ResolvedTrail | null;
  activeRegion: RegionKey | 'ALL';
  onSelectTrail: (trail: ResolvedTrail) => void;
}

const SHORT_TIER_CODE: Record<DifficultyLevel, string> = {
  學齡前: '幼',
  青少年: '青',
  壯年: '壯',
  老年: '老',
};

interface MarkerItemProps {
  trail: ResolvedTrail;
  isSelected: boolean;
  zIndex: number;
  onSelect: (
    trail: ResolvedTrail,
    marker: google.maps.marker.AdvancedMarkerElement
  ) => void;
}

function TrailMarkerItem({
  trail,
  isSelected,
  zIndex,
  onSelect,
}: MarkerItemProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const meta = DIFFICULTY_META[trail.difficulty];

  return (
    <AdvancedMarker
      ref={markerRef}
      position={trail.location}
      zIndex={zIndex}
      title={`${trail.name}（${trail.difficulty}）`}
      onClick={() => {
        if (marker) {
          onSelect(trail, marker);
        }
      }}
    >
      <div
        className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold shadow-sm transition-transform duration-150 cursor-pointer ${
          isSelected
            ? 'scale-110 border-white ring-2 ring-[#181A18] text-white'
            : 'border-white/90 text-white hover:scale-105'
        }`}
        style={{ backgroundColor: meta.colorHex }}
      >
        <span>{SHORT_TIER_CODE[trail.difficulty]}</span>
        {isSelected && (
          <span className="max-w-[110px] truncate">{trail.name}</span>
        )}
      </div>
    </AdvancedMarker>
  );
}

function MapCameraSync({
  selectedTrail,
  activeRegion,
}: {
  selectedTrail: ResolvedTrail | null;
  activeRegion: RegionKey | 'ALL';
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !selectedTrail) return;
    map.panTo(selectedTrail.location);
    const currentZoom = map.getZoom() ?? 10;
    if (currentZoom < 12) {
      map.setZoom(13);
    }
  }, [map, selectedTrail]);

  useEffect(() => {
    if (!map) return;
    const viewport = REGION_VIEWPORTS[activeRegion];
    map.panTo(viewport.center);
    map.setZoom(viewport.zoom);
  }, [map, activeRegion]);

  return null;
}

export function TrailMap({
  trails,
  selectedTrail,
  activeRegion,
  onSelectTrail,
}: TrailMapProps) {
  const isLoaded = useApiIsLoaded();
  const loadingStatus = useApiLoadingStatus();
  const map = useMap();

  const [infoAnchor, setInfoAnchor] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [infoTrail, setInfoTrail] = useState<ResolvedTrail | null>(null);

  const handleMarkerSelect = useCallback(
    (
      trail: ResolvedTrail,
      marker: google.maps.marker.AdvancedMarkerElement
    ) => {
      setInfoAnchor(marker);
      setInfoTrail(trail);
      onSelectTrail(trail);
    },
    [onSelectTrail]
  );

  const handleRegionJump = useCallback(
    (target: RegionKey | 'ALL') => {
      if (!map) return;
      const vp = REGION_VIEWPORTS[target];
      map.panTo(vp.center);
      map.setZoom(vp.zoom);
    },
    [map]
  );

  const sortedTrails = [...trails].sort(
    (a, b) => b.location.lat - a.location.lat
  );

  return (
    <section
      id="map-section"
      aria-label="北北基桃宜步道互動地圖"
      className="overflow-hidden rounded-xl border border-[#E2DFD7] bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2DFD7] px-4 py-3">
        <div>
          <h2 className="font-serif text-base font-bold text-[#181A18]">
            北北基桃宜步道分佈地圖
          </h2>
          <p className="text-xs text-[#5A615B]">
            點擊地圖標記可同步檢視步道資訊與當地即時氣象
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => handleRegionJump('ALL')}
            className="rounded-md border border-[#E2DFD7] bg-[#F8F7F3] px-2.5 py-1 text-xs font-medium text-[#181A18] hover:bg-[#EFECE6] whitespace-nowrap shrink-0 cursor-pointer"
          >
            全區
          </button>
          {REGIONS.map((region) => (
            <button
              key={region}
              type="button"
              onClick={() => handleRegionJump(region)}
              className="rounded-md border border-[#E2DFD7] bg-white px-2.5 py-1 text-xs font-medium text-[#5A615B] hover:text-[#181A18] hover:bg-[#F8F7F3] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {region.replace(/[市縣]/, '')}
            </button>
          ))}
        </div>
      </div>

      {/* Explicit height container per CF2 */}
      <div
        className="relative h-[380px] w-full bg-[#EFECE6] sm:h-[420px]"
        data-testid="trail-map-container"
      >
        {(loadingStatus === APILoadingStatus.FAILED ||
          loadingStatus === APILoadingStatus.AUTH_FAILURE) && (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <p className="font-serif text-base font-semibold text-[#181A18]">
              目前無法載入 Google 地圖圖層
            </p>
            <p className="mt-1 text-xs text-[#5A615B]">
              請確認網路連線或稍後重新整理頁面。左側清單與步道詳細規格仍可正常瀏覽。
            </p>
          </div>
        )}

        {!isLoaded &&
          loadingStatus !== APILoadingStatus.FAILED &&
          loadingStatus !== APILoadingStatus.AUTH_FAILURE && (
            <div className="flex h-full items-center justify-center text-sm text-[#5A615B]">
              正在載入 Google 地圖與北台灣圖資…
            </div>
          )}

        {isLoaded && (
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={REGION_VIEWPORTS.ALL.center}
            defaultZoom={REGION_VIEWPORTS.ALL.zoom}
            gestureHandling="greedy"
            mapTypeControl={false}
            streetViewControl={false}
            fullscreenControl={true}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
            onClick={() => {
              setInfoAnchor(null);
              setInfoTrail(null);
            }}
          >
            <MapCameraSync
              selectedTrail={selectedTrail}
              activeRegion={activeRegion}
            />

            {sortedTrails.map((trail, index) => {
              const isSelected = selectedTrail?.id === trail.id;
              return (
                <TrailMarkerItem
                  key={trail.id}
                  trail={trail}
                  isSelected={isSelected}
                  zIndex={isSelected ? 1000 : index + 1}
                  onSelect={handleMarkerSelect}
                />
              );
            })}

            {infoAnchor && infoTrail && (
              <InfoWindow
                anchor={infoAnchor}
                pixelOffset={[0, -6]}
                onCloseClick={() => {
                  setInfoAnchor(null);
                  setInfoTrail(null);
                }}
              >
                <div className="min-w-[180px] max-w-[230px] p-1 text-[#181A18]">
                  <p className="text-[11px] font-medium text-[#5A615B]">
                    {infoTrail.region} · {infoTrail.difficulty}
                  </p>
                  <p className="mt-0.5 font-serif text-sm font-bold text-[#181A18]">
                    {infoTrail.name}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#5A615B] tabular-nums">
                    {infoTrail.distanceKm.toFixed(1)} km · 爬升{' '}
                    {infoTrail.elevationGainM}m
                    {infoTrail.rating != null
                      ? ` · ★ ${infoTrail.rating.toFixed(1)}`
                      : ''}
                  </p>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        )}
      </div>

      {/* Map difficulty legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2DFD7] bg-[#F8F7F3] px-4 py-2.5 text-xs text-[#5A615B]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-medium text-[#181A18]">難度標記：</span>
          {DIFFICULTY_LEVELS.map((lvl) => {
            const meta = DIFFICULTY_META[lvl];
            return (
              <span
                key={lvl}
                className="inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span
                  className="inline-flex h-5 w-5 items-center justify-center rounded text-[11px] font-bold text-white"
                  style={{ backgroundColor: meta.colorHex }}
                >
                  {SHORT_TIER_CODE[lvl]}
                </span>
                <span>{lvl}</span>
              </span>
            );
          })}
        </div>
        <span className="font-mono text-[11px] tabular-nums">
          顯示 {trails.length} 處標記
        </span>
      </div>
    </section>
  );
}
