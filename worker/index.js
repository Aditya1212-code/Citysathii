const forecastUrl = 'https://api.open-meteo.com/v1/forecast?latitude=18.52&longitude=73.86&current=temperature_2m,apparent_temperature,weather_code&timezone=Asia%2FKolkata';
let cachedWeather;

async function fetchWeather() {
  const response = await fetch(forecastUrl, {signal: AbortSignal.timeout(7000)});
  if (!response.ok) throw new Error('Upstream weather request failed');
  const {current} = await response.json();
  if (![current?.temperature_2m, current?.apparent_temperature, current?.weather_code].every(Number.isFinite)) {
    throw new Error('Incomplete weather data');
  }
  return {
    temperature_2m: current.temperature_2m,
    apparent_temperature: current.apparent_temperature,
    weather_code: current.weather_code
  };
}

export default {
  async fetch(request) {
    const {pathname} = new URL(request.url);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', {status: 405, headers: {Allow: 'GET, HEAD'}});
    }

    let response;
    if (pathname === '/api/places') {
      response = Response.json({places}, {headers: {'Cache-Control': 'private, max-age=300'}});
    } else if (pathname === '/api/weather') {
      try {
        if (!cachedWeather || Date.now() >= cachedWeather.expiresAt) {
          const current = await fetchWeather();
          cachedWeather = {current, expiresAt: Date.now() + 5 * 60 * 1000};
        }
        response = Response.json({current: cachedWeather.current}, {headers: {'Cache-Control': 'private, max-age=60'}});
      } catch {
        response = Response.json({error: 'Weather unavailable'}, {status: 503, headers: {'Cache-Control': 'no-store'}});
      }
    } else if (Object.hasOwn(assets, pathname)) {
      const [body, contentType] = assets[pathname];
      response = new Response(body, {headers: {'Content-Type': contentType, 'X-Content-Type-Options': 'nosniff'}});
    } else {
      response = new Response('Not found', {status: 404});
    }
    return request.method === 'HEAD' ? new Response(null, response) : response;
  }
};
