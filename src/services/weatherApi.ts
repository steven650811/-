import type { TrailWeatherData, WeatherForecastDay } from '../types/trail';

const WEATHER_CACHE_TTL_MS = 15 * 60 * 1000;
const WEATHER_STORAGE_PREFIX = 'tw_trail_weather_v1_';
const memoryWeatherCache: Record<string, TrailWeatherData> = {};

function dispatchQuotaExceeded(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

function getCacheKey(lat: number, lng: number): string {
  return `${lat.toFixed(2)},${lng.toFixed(2)}`;
}

function readCachedWeather(key: string): TrailWeatherData | null {
  const mem = memoryWeatherCache[key];
  if (mem && Date.now() - mem.fetchedAt < WEATHER_CACHE_TTL_MS) {
    return mem;
  }
  try {
    const raw = sessionStorage.getItem(`${WEATHER_STORAGE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TrailWeatherData;
    if (Date.now() - parsed.fetchedAt < WEATHER_CACHE_TTL_MS) {
      memoryWeatherCache[key] = parsed;
      return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function writeCachedWeather(key: string, data: TrailWeatherData): void {
  memoryWeatherCache[key] = data;
  try {
    sessionStorage.setItem(`${WEATHER_STORAGE_PREFIX}${key}`, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

async function checkWeatherResponse(res: Response): Promise<Record<string, unknown>> {
  let payload: Record<string, unknown> = {};
  try {
    payload = (await res.json()) as Record<string, unknown>;
  } catch {
    payload = {};
  }

  const errObj = payload.error as { status?: string; message?: string } | undefined;
  if (res.status === 429 || errObj?.status === 'RESOURCE_EXHAUSTED') {
    dispatchQuotaExceeded();
    throw new Error('Google Maps Weather API 配額已達上限');
  }

  if (!res.ok) {
    throw new Error(
      errObj?.message || `無法取得即時氣象資料 (${res.status})`
    );
  }

  return payload;
}

function formatDateLabel(displayDate?: {
  year?: number;
  month?: number;
  day?: number;
}): string {
  if (!displayDate?.month || !displayDate?.day) return '--/--';
  const date = new Date(
    displayDate.year ?? new Date().getFullYear(),
    displayDate.month - 1,
    displayDate.day
  );
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
  const weekday = weekdays[date.getDay()] ?? '';
  return `${displayDate.month}/${displayDate.day} (${weekday})`;
}

export async function fetchTrailWeather(
  lat: number,
  lng: number,
  apiKey: string,
  forceRefresh = false
): Promise<TrailWeatherData> {
  if (!apiKey) {
    throw new Error('尚未設定 Google Maps API 金鑰');
  }

  const cacheKey = getCacheKey(lat, lng);
  if (!forceRefresh) {
    const cached = readCachedWeather(cacheKey);
    if (cached) return cached;
  }

  const currentUrl = new URL(
    'https://weather.googleapis.com/v1/currentConditions:lookup'
  );
  currentUrl.searchParams.set('key', apiKey);
  currentUrl.searchParams.set('location.latitude', String(lat));
  currentUrl.searchParams.set('location.longitude', String(lng));
  currentUrl.searchParams.set('unitsSystem', 'METRIC');
  currentUrl.searchParams.set('languageCode', 'zh-TW');

  const forecastUrl = new URL(
    'https://weather.googleapis.com/v1/forecast/days:lookup'
  );
  forecastUrl.searchParams.set('key', apiKey);
  forecastUrl.searchParams.set('location.latitude', String(lat));
  forecastUrl.searchParams.set('location.longitude', String(lng));
  forecastUrl.searchParams.set('unitsSystem', 'METRIC');
  forecastUrl.searchParams.set('languageCode', 'zh-TW');
  forecastUrl.searchParams.set('days', '3');
  forecastUrl.searchParams.set('pageSize', '3');

  const headers = {
    'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
  };

  const [currentRes, forecastRes] = await Promise.all([
    fetch(currentUrl.toString(), { method: 'GET', headers }),
    fetch(forecastUrl.toString(), { method: 'GET', headers }),
  ]);

  const currentData = await checkWeatherResponse(currentRes);

  let forecastDays: WeatherForecastDay[] = [];
  if (forecastRes.ok) {
    try {
      const forecastJson = (await forecastRes.json()) as {
        forecastDays?: Array<{
          displayDate?: { year?: number; month?: number; day?: number };
          daytimeForecast?: {
            weatherCondition?: {
              iconBaseUri?: string;
              description?: { text?: string };
              type?: string;
            };
            precipitation?: { probability?: { percent?: number } };
          };
          maxTemperature?: { degrees?: number };
          minTemperature?: { degrees?: number };
        }>;
      };
      forecastDays = (forecastJson.forecastDays ?? []).slice(0, 3).map((d) => ({
        dateLabel: formatDateLabel(d.displayDate),
        conditionText:
          d.daytimeForecast?.weatherCondition?.description?.text ?? '多雲',
        conditionType:
          d.daytimeForecast?.weatherCondition?.type ?? 'CLOUDY',
        iconUri: d.daytimeForecast?.weatherCondition?.iconBaseUri
          ? `${d.daytimeForecast.weatherCondition.iconBaseUri}.svg`
          : undefined,
        maxTempC: Math.round(d.maxTemperature?.degrees ?? 24),
        minTempC: Math.round(d.minTemperature?.degrees ?? 18),
        precipProbability:
          d.daytimeForecast?.precipitation?.probability?.percent ?? 0,
      }));
    } catch {
      forecastDays = [];
    }
  } else if (forecastRes.status === 429) {
    dispatchQuotaExceeded();
  }

  const wc = currentData.weatherCondition as
    | {
        iconBaseUri?: string;
        description?: { text?: string };
        type?: string;
      }
    | undefined;
  const tempObj = currentData.temperature as { degrees?: number } | undefined;
  const feelsObj = currentData.feelsLikeTemperature as
    | { degrees?: number }
    | undefined;
  const precipObj = currentData.precipitation as
    | { probability?: { percent?: number }; qpf?: { quantity?: number } }
    | undefined;
  const windObj = currentData.wind as
    | { direction?: { cardinal?: string }; speed?: { value?: number } }
    | undefined;

  const result: TrailWeatherData = {
    fetchedAt: Date.now(),
    temperatureC: Math.round((tempObj?.degrees ?? 22) * 10) / 10,
    feelsLikeC: Math.round((feelsObj?.degrees ?? tempObj?.degrees ?? 22) * 10) / 10,
    conditionText: wc?.description?.text ?? '多雲',
    conditionType: wc?.type ?? 'CLOUDY',
    iconUri: wc?.iconBaseUri ? `${wc.iconBaseUri}.svg` : undefined,
    relativeHumidity: Number(currentData.relativeHumidity ?? 65),
    uvIndex: Number(currentData.uvIndex ?? 2),
    precipProbability: Number(precipObj?.probability?.percent ?? 10),
    precipMm: Number(precipObj?.qpf?.quantity ?? 0),
    windSpeedKmh: Math.round(Number(windObj?.speed?.value ?? 8)),
    windCardinal: windObj?.direction?.cardinal ?? 'NORTH',
    isDaytime: Boolean(currentData.isDaytime ?? true),
    forecastDays,
  };

  writeCachedWeather(cacheKey, result);
  return result;
}
