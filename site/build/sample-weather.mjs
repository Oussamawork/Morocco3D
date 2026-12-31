// Test only. Cloud sessions may not reach open-meteo.com, so the local test server answers those requests with steady sample weather.
// Real weather is checked on the live site instead (see cloud.sh live).
const real = globalThis.fetch, HOURS = 144;
globalThis.fetch = async (u, o) => {
  const url = new URL(u); if (!url.hostname.endsWith('open-meteo.com')) return real(u, o);
  const t0 = Math.floor(Date.now() / 864e5) * 86400 - 2 * 86400, fill = f => Array.from({ length: HOURS }, (_, i) => f(i));
  const value = { temperature_2m: 18, relative_humidity_2m: 70, precipitation: 0, cloud_cover: 30, wind_speed_10m: 14, wind_direction_10m: 300, weather_code: 1, wave_height: 1.6, wave_direction: 305, wave_period: 11, sea_surface_temperature: 18, pm10: 20, pm2_5: 9, dust: 5, european_aqi: 25 };
  const hourly = { time: fill(i => t0 + i * 3600) };
  for (const k of url.searchParams.get('hourly').split(',')) hourly[k] = fill(i => k === 'sea_level_height_msl' ? Math.sin(i / 12.42 * 2 * Math.PI) : value[k]);
  return Response.json({ hourly });
};
