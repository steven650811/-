import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyPlaceToTrailProfile,
  countByDifficulty,
  countByRegion,
  detectRegionFromAddress,
  evaluateHikingWeatherSuitability,
  filterTrails,
  formatDuration,
} from './trailLogic';
import type { ResolvedTrail, TrailWeatherData } from '../types/trail';

test('detectRegionFromAddress normalizes 臺 and 台 correctly', () => {
  assert.equal(detectRegionFromAddress('110台灣臺北市信義區信義路五段', '新北市'), '台北市');
  assert.equal(detectRegionFromAddress('224新北市瑞芳區祈堂路', '台北市'), '新北市');
  assert.equal(detectRegionFromAddress('202基隆市中正區北寧路', '台北市'), '基隆市');
  assert.equal(detectRegionFromAddress('336桃園市復興區華陵里', '台北市'), '桃園市');
  assert.equal(detectRegionFromAddress('262宜蘭縣礁溪鄉忠孝路', '台北市'), '宜蘭縣');
});

test('classifyPlaceToTrailProfile matches curated iconic trails into the 4 age difficulty tiers', () => {
  const dagouxi = classifyPlaceToTrailProfile('大溝溪生態治水園區', '台北市內湖區', '台北市');
  assert.equal(dagouxi.difficulty, '學齡前');
  assert.equal(dagouxi.isMatchedCurated, true);

  const bitou = classifyPlaceToTrailProfile('鼻頭角步道', '新北市瑞芳區', '新北市');
  assert.equal(bitou.difficulty, '青少年');
  assert.equal(bitou.region, '新北市');

  const matcha = classifyPlaceToTrailProfile('聖母登山步道(抹茶山)', '宜蘭縣礁溪鄉', '宜蘭縣');
  assert.equal(matcha.difficulty, '壯年');
  assert.equal(matcha.region, '宜蘭縣');

  const erziping = classifyPlaceToTrailProfile('二子坪步道', '台北市北投區', '台北市');
  assert.equal(erziping.difficulty, '老年');
  assert.equal(erziping.region, '台北市');

  const shiyun = classifyPlaceToTrailProfile('石雲森林步道', '新北市五股區', '新北市');
  assert.equal(shiyun.isMatchedCurated, false);
});

test('filterTrails filters accurately by region, difficulty, search query, and favorites', () => {
  const sampleTrails: ResolvedTrail[] = [
    {
      id: 't1',
      placeId: 'p1',
      name: '大溝溪生態步道',
      region: '台北市',
      difficulty: '學齡前',
      formattedAddress: '台北市內湖區',
      location: { lat: 25.08, lng: 121.6 },
      distanceKm: 1.8,
      durationMin: 45,
      elevationGainM: 35,
      surfaceType: '石板',
      facilities: [],
      summary: '親水綠廊',
      ageGuidance: '推車友善',
      imageUrl: '',
      isMatchedCurated: true,
    },
    {
      id: 't2',
      placeId: 'p2',
      name: '聖母登山步道',
      region: '宜蘭縣',
      difficulty: '壯年',
      formattedAddress: '宜蘭縣礁溪鄉',
      location: { lat: 24.83, lng: 121.74 },
      distanceKm: 10.6,
      durationMin: 300,
      elevationGainM: 760,
      surfaceType: '山徑階梯',
      facilities: [],
      summary: '抹茶山稜線',
      ageGuidance: '高強度耐力',
      imageUrl: '',
      isMatchedCurated: true,
    },
  ];

  assert.equal(
    filterTrails(sampleTrails, {
      region: '台北市',
      difficulty: 'ALL',
      query: '',
      favoritesOnly: false,
      favoriteIds: [],
    }).length,
    1
  );

  assert.equal(
    filterTrails(sampleTrails, {
      region: 'ALL',
      difficulty: '壯年',
      query: '抹茶',
      favoritesOnly: false,
      favoriteIds: [],
    })[0].id,
    't2'
  );

  assert.equal(
    filterTrails(sampleTrails, {
      region: 'ALL',
      difficulty: 'ALL',
      query: '',
      favoritesOnly: true,
      favoriteIds: ['t1'],
    }).length,
    1
  );

  assert.deepEqual(countByDifficulty(sampleTrails), {
    學齡前: 1,
    青少年: 0,
    壯年: 1,
    老年: 0,
  });
  assert.deepEqual(countByRegion(sampleTrails)['宜蘭縣'], 1);
});

test('evaluateHikingWeatherSuitability returns appropriate hiking advisories', () => {
  const idealWeather: TrailWeatherData = {
    fetchedAt: Date.now(),
    temperatureC: 22,
    feelsLikeC: 22,
    conditionText: '晴時多雲',
    conditionType: 'PARTLY_CLOUDY',
    relativeHumidity: 58,
    uvIndex: 4,
    precipProbability: 10,
    precipMm: 0,
    windSpeedKmh: 10,
    windCardinal: 'EAST',
    isDaytime: true,
    forecastDays: [],
  };
  assert.equal(evaluateHikingWeatherSuitability(idealWeather).level, '適宜出發');

  const rainyWeather: TrailWeatherData = {
    ...idealWeather,
    precipProbability: 85,
    precipMm: 8,
  };
  assert.equal(evaluateHikingWeatherSuitability(rainyWeather).level, '建議改期');

  const hotUvWeather: TrailWeatherData = {
    ...idealWeather,
    temperatureC: 33,
    feelsLikeC: 36,
    uvIndex: 9,
  };
  assert.equal(evaluateHikingWeatherSuitability(hotUvWeather).level, '留意天候');
});

test('formatDuration renders readable Traditional Chinese durations', () => {
  assert.equal(formatDuration(45), '45 分鐘');
  assert.equal(formatDuration(120), '2 小時');
  assert.equal(formatDuration(95), '1 小時 35 分');
});
