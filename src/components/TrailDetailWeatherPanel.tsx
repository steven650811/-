import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  CloudRain,
  CloudSun,
  Droplets,
  ExternalLink,
  MapPin,
  RefreshCw,
  Sun,
  Wind,
} from 'lucide-react';
import { DIFFICULTY_META } from '../data/trailKnowledge';
import { fetchTrailWeather } from '../services/weatherApi';
import type { ResolvedTrail, TrailWeatherData } from '../types/trail';
import {
  evaluateHikingWeatherSuitability,
  formatDuration,
  translateWindCardinal,
} from '../utils/trailLogic';

interface TrailDetailWeatherPanelProps {
  trail: ResolvedTrail | null;
  apiKey: string;
  isFavorite: boolean;
  onToggleFavorite: (trailId: string) => void;
}

function ForecastConditionIcon({
  conditionType,
  conditionText,
}: {
  conditionType: string;
  conditionText: string;
}) {
  if (
    /RAIN|SHOWER|STORM|THUNDER/i.test(conditionType) ||
    /雨|雷/.test(conditionText)
  ) {
    return <CloudRain className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" aria-hidden="true" />;
  }
  if (/CLOUD|FOG|MIST|OVERCAST/i.test(conditionType) || /雲|陰|霧/.test(conditionText)) {
    return <CloudSun className="h-3.5 w-3.5 shrink-0 text-[#5A615B]" aria-hidden="true" />;
  }
  return <Sun className="h-3.5 w-3.5 shrink-0 text-[#B45309]" aria-hidden="true" />;
}

export function TrailDetailWeatherPanel({
  trail,
  apiKey,
  isFavorite,
  onToggleFavorite,
}: TrailDetailWeatherPanelProps) {
  const [weather, setWeather] = useState<TrailWeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [weatherIconFailed, setWeatherIconFailed] = useState(false);
  const [trailImgFailed, setTrailImgFailed] = useState(false);

  const loadWeather = useCallback(
    async (targetTrail: ResolvedTrail, force = false) => {
      setWeatherLoading(true);
      setWeatherError(null);
      setWeatherIconFailed(false);
      try {
        const data = await fetchTrailWeather(
          targetTrail.location.lat,
          targetTrail.location.lng,
          apiKey,
          force
        );
        setWeather(data);
      } catch (err: unknown) {
        setWeather(null);
        setWeatherError(
          err instanceof Error ? err.message : '無法讀取即時氣象資訊'
        );
      } finally {
        setWeatherLoading(false);
      }
    },
    [apiKey]
  );

  useEffect(() => {
    setTrailImgFailed(false);
    if (!trail) {
      setWeather(null);
      setWeatherError(null);
      return;
    }
    void loadWeather(trail, false);
  }, [trail, loadWeather]);

  if (!trail) {
    return (
      <section
        id="weather-panel"
        className="rounded-xl border border-[#E2DFD7] bg-white p-8 text-center"
      >
        <p className="font-serif text-base font-semibold text-[#181A18]">
          請從左側列表或地圖選擇一條步道
        </p>
        <p className="mt-1.5 text-sm text-[#5A615B]">
          選取步道後，這裡將立即呈現詳細健行簡介、分齡建議與當地即時天氣預報。
        </p>
      </section>
    );
  }

  const meta = DIFFICULTY_META[trail.difficulty];
  const suitability = weather
    ? evaluateHikingWeatherSuitability(weather)
    : null;

  return (
    <section
      id="weather-panel"
      aria-label={`${trail.name} 步道詳情與即時天氣`}
      className="overflow-hidden rounded-xl border border-[#E2DFD7] bg-white"
    >
      {/* Top photo banner with measured scrim */}
      <div className="relative h-48 w-full overflow-hidden bg-[#E8E5DC] sm:h-52">
        {!trailImgFailed ? (
          <img
            src={trail.imageUrl}
            alt={`${trail.name} 步道風貌`}
            referrerPolicy="no-referrer"
            onError={() => setTrailImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1B4332]/20 to-[#5A615B]/20 text-sm font-medium text-[#181A18]">
            {trail.name}
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-5 text-white">
          <div className="min-w-0">
            <p className="text-xs font-medium text-white/85">
              {trail.region} · {trail.difficulty}（{meta.ageRange}）
              {trail.rating != null ? ` · Google 評分 ${trail.rating.toFixed(1)}` : ''}
            </p>
            <h2 className="mt-1 font-serif text-xl font-bold leading-snug sm:text-2xl truncate">
              {trail.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onToggleFavorite(trail.id)}
            aria-pressed={isFavorite}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isFavorite
                ? 'bg-white text-[#1B4332]'
                : 'bg-black/45 text-white border border-white/30 hover:bg-black/65'
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            <span>{isFavorite ? '已收藏' : '收藏步道'}</span>
          </button>
        </div>
      </div>

      {/* Trail Specs Strip (Hairline grid, no nested cards) */}
      <div className="grid grid-cols-2 divide-y divide-x divide-[#E2DFD7] border-b border-[#E2DFD7] sm:grid-cols-4 sm:divide-y-0">
        <div className="px-4 py-3">
          <p className="text-xs text-[#5A615B]">步道全長</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-[#181A18] tabular-nums">
            {trail.distanceKm.toFixed(1)} 公里
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-[#5A615B]">預估步行</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-[#181A18] tabular-nums">
            {formatDuration(trail.durationMin)}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-[#5A615B]">累積爬升</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-[#181A18] tabular-nums">
            {trail.elevationGainM} 公尺
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-[#5A615B]">路面性質</p>
          <p className="mt-0.5 text-sm font-medium text-[#181A18] truncate" title={trail.surfaceType}>
            {trail.surfaceType}
          </p>
        </div>
      </div>

      {/* Editorial Description & Age Suitability */}
      <div className="space-y-4 p-4 sm:p-5">
        <div>
          <h3 className="text-xs font-semibold tracking-wide text-[#5A615B]">
            步道簡介與分齡建議
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#181A18]">
            {trail.summary}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#2D332E]">
            <span className={`font-semibold ${meta.textClass}`}>
              {trail.difficulty}適性評估：
            </span>
            {trail.ageGuidance}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2DFD7] pt-3 text-xs text-[#5A615B]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium text-[#181A18]">沿線設施：</span>
            {trail.facilities.map((fac, idx) => (
              <span key={fac} className="inline-flex items-center gap-2">
                <span>{fac}</span>
                {idx < trail.facilities.length - 1 && (
                  <span className="text-[#BDB8AC]" aria-hidden="true">
                    ·
                  </span>
                )}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-[#5A615B]">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="max-w-[220px] truncate">{trail.formattedAddress}</span>
            </span>
            {trail.googleMapsURI && (
              <a
                href={trail.googleMapsURI}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#1B4332] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                <span>在 Google 地圖開啟</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Live Weather Section */}
      <div className="border-t border-[#E2DFD7] bg-[#F8F7F3] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-base font-bold text-[#181A18]">
              登山口即時天氣與 3 日預報
            </h3>
            <p className="text-xs text-[#5A615B]">
              座標 {trail.location.lat.toFixed(4)}, {trail.location.lng.toFixed(4)} 實時觀測
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadWeather(trail, true)}
            disabled={weatherLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DFD7] bg-white px-3 py-1.5 text-xs font-medium text-[#181A18] hover:bg-[#EFECE6] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${weatherLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>更新氣象</span>
          </button>
        </div>

        {weatherLoading && !weather && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 animate-pulse">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-16 rounded-lg border border-[#E2DFD7] bg-white p-3"
              />
            ))}
          </div>
        )}

        {weatherError && !weather && (
          <div className="mt-4 rounded-lg border border-[#E2DFD7] bg-white p-4 text-center">
            <p className="text-sm text-[#181A18]">{weatherError}</p>
            <button
              type="button"
              onClick={() => void loadWeather(trail, true)}
              className="mt-3 rounded-lg bg-[#1B4332] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#143326] cursor-pointer"
            >
              重新讀取氣象
            </button>
          </div>
        )}

        {weather && suitability && (
          <div className="mt-4 space-y-4" data-testid="live-weather-content">
            {/* Current conditions primary readout */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="col-span-2 flex items-center gap-3 rounded-lg border border-[#E2DFD7] bg-white p-3.5">
                {weather.iconUri && !weatherIconFailed ? (
                  <img
                    src={weather.iconUri}
                    alt={weather.conditionText}
                    referrerPolicy="no-referrer"
                    onError={() => setWeatherIconFailed(true)}
                    className="h-11 w-11 shrink-0"
                  />
                ) : (
                  <CloudSun
                    className="h-10 w-10 shrink-0 text-[#1B4332]"
                    aria-hidden="true"
                  />
                )}
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-2xl font-bold text-[#181A18] tabular-nums">
                      {weather.temperatureC}°C
                    </span>
                    <span className="text-sm font-medium text-[#454B46]">
                      {weather.conditionText}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-[#5A615B] tabular-nums">
                    體感溫度 {weather.feelsLikeC}°C
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-[#E2DFD7] bg-white p-3">
                <span className="inline-flex items-center gap-1 text-xs text-[#5A615B]">
                  <CloudRain className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>降雨機率</span>
                </span>
                <p className="mt-1 font-mono text-base font-semibold text-[#181A18] tabular-nums">
                  {weather.precipProbability}%
                </p>
              </div>

              <div className="rounded-lg border border-[#E2DFD7] bg-white p-3">
                <span className="inline-flex items-center gap-1 text-xs text-[#5A615B]">
                  <Wind className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{translateWindCardinal(weather.windCardinal)}</span>
                </span>
                <p className="mt-1 font-mono text-base font-semibold text-[#181A18] tabular-nums">
                  {weather.windSpeedKmh} km/h
                </p>
              </div>

              <div className="rounded-lg border border-[#E2DFD7] bg-white p-3">
                <span className="inline-flex items-center gap-1 text-xs text-[#5A615B]">
                  <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>濕度 / UV</span>
                </span>
                <p className="mt-1 font-mono text-base font-semibold text-[#181A18] tabular-nums">
                  {weather.relativeHumidity}% · {weather.uvIndex}
                </p>
              </div>
            </div>

            {/* Hiking weather suitability advisory (color paired with explicit icon + label, no border-l-4) */}
            <div className="rounded-lg border border-[#E2DFD7] bg-white p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                {suitability.level === '適宜出發' ? (
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-[#2D6A4F]"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertTriangle
                    className={`h-4 w-4 shrink-0 ${
                      suitability.level === '建議改期'
                        ? 'text-[#B91C1C]'
                        : 'text-[#B45309]'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span className="text-xs font-bold text-[#181A18]">
                  健行氣象建議：[{suitability.level}]
                </span>
                <span className="text-xs text-[#454B46]">
                  {suitability.headline}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5A615B]">
                {suitability.tips.join(' ')}
              </p>
            </div>

            {/* 3-day forecast strip */}
            {weather.forecastDays.length > 0 && (
              <div className="divide-y divide-[#E2DFD7] rounded-lg border border-[#E2DFD7] bg-white">
                {weather.forecastDays.map((day) => (
                  <div
                    key={day.dateLabel}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                  >
                    <span className="w-24 font-mono font-medium text-[#181A18] tabular-nums">
                      {day.dateLabel}
                    </span>
                    <span className="flex flex-1 items-center gap-2 text-[#454B46]">
                      <ForecastConditionIcon
                        conditionType={day.conditionType}
                        conditionText={day.conditionText}
                      />
                      <span>{day.conditionText}</span>
                    </span>
                    <span className="font-mono text-[#5A615B] tabular-nums">
                      雨 {day.precipProbability}%
                    </span>
                    <span className="w-20 text-right font-mono font-semibold text-[#181A18] tabular-nums">
                      {day.minTempC}°–{day.maxTempC}°C
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
