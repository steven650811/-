export type RegionKey = '台北市' | '新北市' | '基隆市' | '桃園市' | '宜蘭縣';

export type DifficultyLevel = '學齡前' | '青少年' | '壯年' | '老年';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface TrailKnowledgeProfile {
  key: string;
  titleKeywords: string[];
  canonicalName: string;
  region: RegionKey;
  difficulty: DifficultyLevel;
  distanceKm: number;
  durationMin: number;
  elevationGainM: number;
  surfaceType: string;
  facilities: string[];
  summary: string;
  ageGuidance: string;
  imageUrl: string;
}

export interface ResolvedTrail {
  id: string;
  placeId: string;
  name: string;
  region: RegionKey;
  difficulty: DifficultyLevel;
  formattedAddress: string;
  location: LatLngPoint;
  rating?: number;
  userRatingCount?: number;
  googleMapsURI?: string;
  distanceKm: number;
  durationMin: number;
  elevationGainM: number;
  surfaceType: string;
  facilities: string[];
  summary: string;
  ageGuidance: string;
  imageUrl: string;
  isMatchedCurated: boolean;
}

export interface WeatherForecastDay {
  dateLabel: string;
  conditionText: string;
  conditionType: string;
  iconUri?: string;
  maxTempC: number;
  minTempC: number;
  precipProbability: number;
}

export interface TrailWeatherData {
  fetchedAt: number;
  temperatureC: number;
  feelsLikeC: number;
  conditionText: string;
  conditionType: string;
  iconUri?: string;
  relativeHumidity: number;
  uvIndex: number;
  precipProbability: number;
  precipMm: number;
  windSpeedKmh: number;
  windCardinal: string;
  isDaytime: boolean;
  forecastDays: WeatherForecastDay[];
}

export interface HikingSuitability {
  level: '適宜出發' | '留意天候' | '建議改期';
  headline: string;
  tips: string[];
}
