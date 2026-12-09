import {
  CURATED_TRAIL_KNOWLEDGE,
  DIFFICULTY_LEVELS,
  DIFFICULTY_META,
  REGIONS,
  TIER_IMAGES,
} from '../data/trailKnowledge';
import type {
  DifficultyLevel,
  HikingSuitability,
  RegionKey,
  ResolvedTrail,
  TrailWeatherData,
} from '../types/trail';

export function normalizeTwText(text: string): string {
  return text.replace(/臺/g, '台').trim();
}

export function detectRegionFromAddress(
  formattedAddress: string,
  fallbackRegion: RegionKey
): RegionKey {
  const normalized = normalizeTwText(formattedAddress);
  for (const region of REGIONS) {
    const shortName = region.slice(0, 2);
    if (normalized.includes(region) || normalized.includes(shortName)) {
      return region;
    }
  }
  return fallbackRegion;
}

export interface ClassifiedTrailAttributes {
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
  isMatchedCurated: boolean;
}

export function classifyPlaceToTrailProfile(
  placeName: string,
  formattedAddress: string,
  fallbackRegion: RegionKey
): ClassifiedTrailAttributes {
  const normalizedName = normalizeTwText(placeName);
  const region = detectRegionFromAddress(formattedAddress, fallbackRegion);

  // 1. Match against curated Northern Taiwan trail knowledge base
  for (const item of CURATED_TRAIL_KNOWLEDGE) {
    const hit = item.titleKeywords.some((kw) =>
      normalizedName.includes(normalizeTwText(kw))
    );
    if (hit) {
      return {
        region: item.region,
        difficulty: item.difficulty,
        distanceKm: item.distanceKm,
        durationMin: item.durationMin,
        elevationGainM: item.elevationGainM,
        surfaceType: item.surfaceType,
        facilities: item.facilities,
        summary: item.summary,
        ageGuidance: item.ageGuidance,
        imageUrl: item.imageUrl,
        isMatchedCurated: true,
      };
    }
  }

  // 2. Deterministic terrain keyword classification for live-discovered Places
  let difficulty: DifficultyLevel = '青少年';
  let distanceKm = 2.5;
  let durationMin = 65;
  let elevationGainM = 130;
  let surfaceType = '石板階梯與林蔭土徑';
  let facilities = ['指示路牌', '沿途樹蔭'];
  let ageGuidance =
    '路線具備適度階梯起伏與自然探索樂趣，適合青少年與一般家庭安排半日健行。';

  if (
    /親子|生態|溪|公園|園區|水圳|花廊|木棧|賞鳥|濕地|植物/.test(normalizedName) &&
    !/主峰|連峰|登頂|縱走/.test(normalizedName)
  ) {
    difficulty = '學齡前';
    distanceKm = 1.5;
    durationMin = 40;
    elevationGainM = 30;
    surfaceType = '平緩木棧道與親水石板';
    facilities = ['平坦步道', '休憩座椅', '鄰近公廁'];
    ageGuidance =
      '路線平緩、坡度極低且安全性高，適合學齡前幼童牽手漫步或推車同行。';
  } else if (/環湖|森林遊樂區|濱海|平緩|無障礙|林業|吊橋|湖|健康|景觀|木屋/.test(normalizedName)) {
    difficulty = '老年';
    distanceKm = 2.2;
    durationMin = 55;
    elevationGainM = 45;
    surfaceType = '寬敞防滑石板與平緩林道';
    facilities = ['遮雨涼亭', '休憩長椅', '公廁設施'];
    ageGuidance =
      '路面寬敞平順、幾乎無陡急階梯，沿線遮蔭充足，非常適合銀髮族輕鬆健走。';
  } else if (/峰|主峰|連峰|縱走|茶壺|尖|大霸|聖母|古道|好漢|石空/.test(normalizedName)) {
    difficulty = '壯年';
    distanceKm = 5.2;
    durationMin = 155;
    elevationGainM = 380;
    surfaceType = '連續陡階與原始登山土徑';
    facilities = ['山頂三角點', '展望平台'];
    ageGuidance =
      '海拔爬升幅度較大且步行時間長，建議具日常運動習慣與登山裝備之壯年族群挑戰。';
  }

  const meta = DIFFICULTY_META[difficulty];

  return {
    region,
    difficulty,
    distanceKm,
    durationMin,
    elevationGainM,
    surfaceType,
    facilities,
    summary: `位於${region}的熱門健行路線，地勢與林相豐富（${meta.shortLabel}），適合規劃半日戶外踏青與自然觀察。`,
    ageGuidance,
    imageUrl: TIER_IMAGES[difficulty],
    isMatchedCurated: false,
  };
}

export interface TrailFilterOptions {
  region: RegionKey | 'ALL';
  difficulty: DifficultyLevel | 'ALL';
  query: string;
  favoritesOnly: boolean;
  favoriteIds: string[];
}

export function filterTrails(
  trails: ResolvedTrail[],
  options: TrailFilterOptions
): ResolvedTrail[] {
  const q = normalizeTwText(options.query).toLowerCase();
  const favSet = new Set(options.favoriteIds);

  return trails.filter((trail) => {
    if (options.region !== 'ALL' && trail.region !== options.region) {
      return false;
    }
    if (options.difficulty !== 'ALL' && trail.difficulty !== options.difficulty) {
      return false;
    }
    if (options.favoritesOnly && !favSet.has(trail.id)) {
      return false;
    }
    if (q.length > 0) {
      const haystack = normalizeTwText(
        `${trail.name} ${trail.region} ${trail.formattedAddress} ${trail.summary} ${trail.surfaceType}`
      ).toLowerCase();
      if (!haystack.includes(q)) {
        return false;
      }
    }
    return true;
  });
}

export function countByDifficulty(
  trails: ResolvedTrail[]
): Record<DifficultyLevel, number> {
  const counts: Record<DifficultyLevel, number> = {
    學齡前: 0,
    青少年: 0,
    壯年: 0,
    老年: 0,
  };
  for (const trail of trails) {
    if (DIFFICULTY_LEVELS.includes(trail.difficulty)) {
      counts[trail.difficulty] += 1;
    }
  }
  return counts;
}

export function countByRegion(
  trails: ResolvedTrail[]
): Record<RegionKey, number> {
  const counts: Record<RegionKey, number> = {
    台北市: 0,
    新北市: 0,
    基隆市: 0,
    桃園市: 0,
    宜蘭縣: 0,
  };
  for (const trail of trails) {
    counts[trail.region] += 1;
  }
  return counts;
}

export function evaluateHikingWeatherSuitability(
  weather: TrailWeatherData
): HikingSuitability {
  const tips: string[] = [];
  let warningCount = 0;
  let severeCount = 0;

  if (weather.precipProbability >= 70 || weather.precipMm >= 5) {
    severeCount += 1;
    tips.push('降雨機率偏高，山區石階與木棧道易濕滑，建議改期或僅走平緩避雨段。');
  } else if (weather.precipProbability >= 35) {
    warningCount += 1;
    tips.push('有局部陣雨可能，請攜帶輕便雨衣並穿著防滑健行鞋。');
  } else {
    tips.push('降雨機率低，路面預期乾爽好走。');
  }

  if (weather.windSpeedKmh >= 35) {
    severeCount += 1;
    tips.push('陣風強勁，稜線或海岬步道請注意防風保暖，幼童與長輩避免前往迎風高處。');
  } else if (weather.windSpeedKmh >= 20) {
    warningCount += 1;
    tips.push('山區微風較涼，休息時建議加穿薄風衣。');
  }

  if (weather.temperatureC >= 31 || weather.feelsLikeC >= 33) {
    warningCount += 1;
    tips.push('氣溫較高，請多補充水分與電解質，優先選擇林蔭遮蔽率高的步道。');
  } else if (weather.temperatureC <= 13) {
    warningCount += 1;
    tips.push('山區氣溫偏低，建議採洋蔥式穿搭並注意頭部與頸部保暖。');
  }

  if (weather.uvIndex >= 8) {
    warningCount += 1;
    tips.push('紫外線指數偏強，稜線無遮蔭處請配戴遮陽帽並塗抹防曬。');
  }

  if (severeCount > 0) {
    return {
      level: '建議改期',
      headline: '山區天候較不穩定，出發前請審慎評估路況',
      tips,
    };
  }

  if (warningCount > 0) {
    return {
      level: '留意天候',
      headline: '整體可通行，請依以下提醒備妥裝備',
      tips,
    };
  }

  return {
    level: '適宜出發',
    headline: '氣候舒爽宜人，非常適合各年齡層健行出遊',
    tips,
  };
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} 分鐘`;
  }
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins === 0 ? `${hrs} 小時` : `${hrs} 小時 ${mins} 分`;
}

export function translateWindCardinal(cardinal: string): string {
  const map: Record<string, string> = {
    NORTH: '北風',
    NORTH_NORTHEAST: '北北東風',
    NORTHEAST: '東北風',
    EAST_NORTHEAST: '東北東風',
    EAST: '東風',
    EAST_SOUTHEAST: '東南東風',
    SOUTHEAST: '東南風',
    SOUTH_SOUTHEAST: '南南東風',
    SOUTH: '南風',
    SOUTH_SOUTHWEST: '南南西風',
    SOUTHWEST: '西南風',
    WEST_SOUTHWEST: '西南西風',
    WEST: '西風',
    WEST_NORTHWEST: '西北西風',
    NORTHWEST: '西北風',
    NORTH_NORTHWEST: '北北西風',
  };
  return map[cardinal] ?? '微風';
}
