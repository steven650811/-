/// <reference types="google.maps" />
import { useCallback, useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { REGIONAL_DISCOVERY_QUERIES } from '../data/trailKnowledge';
import type { RegionKey, ResolvedTrail } from '../types/trail';
import { classifyPlaceToTrailProfile } from '../utils/trailLogic';

const PLACES_CACHE_KEY = 'tw_northern_trails_places_v2';
const PLACES_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h (within 30-day ToS geospatial cache limit)

interface CachedPlacesPayload {
  savedAt: number;
  trails: ResolvedTrail[];
}

function isQuotaError(err: unknown): boolean {
  const msg = String(err ?? '');
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('Quota')
  );
}

function readCachedTrails(): ResolvedTrail[] | null {
  try {
    const raw = localStorage.getItem(PLACES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedPlacesPayload;
    if (
      Array.isArray(parsed.trails) &&
      parsed.trails.length > 0 &&
      Date.now() - parsed.savedAt < PLACES_CACHE_TTL_MS
    ) {
      return parsed.trails.map((item) => {
        const classified = classifyPlaceToTrailProfile(
          item.name,
          item.formattedAddress,
          item.region
        );
        return { ...item, ...classified };
      });
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function writeCachedTrails(trails: ResolvedTrail[]): void {
  try {
    const payload: CachedPlacesPayload = {
      savedAt: Date.now(),
      trails,
    };
    localStorage.setItem(PLACES_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage write errors
  }
}

function mapPlaceToResolvedTrail(
  place: google.maps.places.Place,
  fallbackRegion: RegionKey
): ResolvedTrail | null {
  if (!place.location || !place.displayName) return null;

  const lat =
    typeof place.location.lat === 'function'
      ? place.location.lat()
      : (place.location as unknown as { lat: number }).lat;
  const lng =
    typeof place.location.lng === 'function'
      ? place.location.lng()
      : (place.location as unknown as { lng: number }).lng;

  if (typeof lat !== 'number' || typeof lng !== 'number') return null;

  const address = place.formattedAddress ?? `${fallbackRegion}`;
  const classified = classifyPlaceToTrailProfile(
    place.displayName,
    address,
    fallbackRegion
  );

  const placeId = place.id || `${fallbackRegion}-${place.displayName}`;

  return {
    id: placeId,
    placeId,
    name: place.displayName,
    region: classified.region,
    difficulty: classified.difficulty,
    formattedAddress: address,
    location: { lat, lng },
    rating: typeof place.rating === 'number' ? place.rating : undefined,
    userRatingCount:
      typeof place.userRatingCount === 'number'
        ? place.userRatingCount
        : undefined,
    googleMapsURI: place.googleMapsURI ?? undefined,
    distanceKm: classified.distanceKm,
    durationMin: classified.durationMin,
    elevationGainM: classified.elevationGainM,
    surfaceType: classified.surfaceType,
    facilities: classified.facilities,
    summary: classified.summary,
    ageGuidance: classified.ageGuidance,
    imageUrl: classified.imageUrl,
    isMatchedCurated: classified.isMatchedCurated,
  };
}

export function useTrailsDirectory() {
  const placesLib = useMapsLibrary('places');

  const [trails, setTrails] = useState<ResolvedTrail[]>(() => readCachedTrails() ?? []);
  const [isLoading, setIsLoading] = useState<boolean>(() => readCachedTrails() === null);
  const [isSearchingCustom, setIsSearchingCustom] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);

  const fetchedOnceRef = useRef(false);
  const inFlightRef = useRef(false);

  const loadRegionalTrails = useCallback(
    async (forceRefresh = false) => {
      if (!placesLib || inFlightRef.current) return;

      if (!forceRefresh) {
        const cached = readCachedTrails();
        if (cached && cached.length > 0) {
          setTrails(cached);
          setIsLoading(false);
          return;
        }
      }

      inFlightRef.current = true;
      setIsLoading(true);
      setError(null);

      try {
        const seenIds: Record<string, boolean> = {};
        const collected: ResolvedTrail[] = [];

        const responses = await Promise.all(
          REGIONAL_DISCOVERY_QUERIES.map(async ({ region, query }) => {
            const { places } = await placesLib.Place.searchByText({
              textQuery: query,
              fields: [
                'id',
                'displayName',
                'formattedAddress',
                'location',
                'rating',
                'userRatingCount',
                'googleMapsURI',
              ],
              language: 'zh-TW',
              region: 'TW',
              maxResultCount: 10,
            });
            return { region, places: places ?? [] };
          })
        );

        for (const { region, places } of responses) {
          for (const place of places) {
            const resolved = mapPlaceToResolvedTrail(place, region);
            if (!resolved) continue;
            if (seenIds[resolved.id]) continue;
            seenIds[resolved.id] = true;
            collected.push(resolved);
          }
        }

        // Prioritize curated matched trails first, then sort by rating
        collected.sort((a, b) => {
          if (a.isMatchedCurated !== b.isMatchedCurated) {
            return a.isMatchedCurated ? -1 : 1;
          }
          return (b.rating ?? 0) - (a.rating ?? 0);
        });

        setTrails(collected);
        writeCachedTrails(collected);
      } catch (err: unknown) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setError('無法從 Google 地圖取得步道圖資，請稍後再試。');
      } finally {
        inFlightRef.current = false;
        setIsLoading(false);
      }
    },
    [placesLib]
  );

  useEffect(() => {
    if (!placesLib || fetchedOnceRef.current) return;
    fetchedOnceRef.current = true;
    void loadRegionalTrails(false);
  }, [placesLib, loadRegionalTrails]);

  const searchCustomTrail = useCallback(
    async (keyword: string): Promise<ResolvedTrail | null> => {
      const trimmed = keyword.trim();
      if (!placesLib || !trimmed) return null;

      setIsSearchingCustom(true);
      setSearchMessage(null);
      try {
        const { places } = await placesLib.Place.searchByText({
          textQuery: `${trimmed} 步道 台灣`,
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'rating',
            'userRatingCount',
            'googleMapsURI',
          ],
          locationBias: {
            north: 25.3,
            south: 24.3,
            east: 122.0,
            west: 121.0,
          },
          language: 'zh-TW',
          region: 'TW',
          maxResultCount: 5,
        });

        if (!places || places.length === 0) {
          setSearchMessage(`在 Google 地圖中找不到與「${trimmed}」相關的步道。`);
          return null;
        }

        const newlyResolved: ResolvedTrail[] = [];
        for (const p of places) {
          const item = mapPlaceToResolvedTrail(p, '台北市');
          if (item) newlyResolved.push(item);
        }

        if (newlyResolved.length === 0) {
          setSearchMessage(`找不到「${trimmed}」的座標資訊。`);
          return null;
        }

        setTrails((prev) => {
          const existing: Record<string, boolean> = {};
          for (const t of prev) existing[t.id] = true;
          const merged = [...prev];
          for (const item of newlyResolved) {
            if (!existing[item.id]) {
              existing[item.id] = true;
              merged.unshift(item);
            }
          }
          writeCachedTrails(merged);
          return merged;
        });

        return newlyResolved[0];
      } catch (err: unknown) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setSearchMessage('搜尋 Google 地圖步道時發生錯誤，請稍後再試。');
        return null;
      } finally {
        setIsSearchingCustom(false);
      }
    },
    [placesLib]
  );

  return {
    trails,
    isLoading,
    isSearchingCustom,
    error,
    searchMessage,
    clearSearchMessage: () => setSearchMessage(null),
    reloadTrails: () => loadRegionalTrails(true),
    searchCustomTrail,
  };
}
