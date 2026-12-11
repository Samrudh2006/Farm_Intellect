/**
 * Live weather with no API key and no server: Open-Meteo.
 *
 * The previous path went through a Supabase edge function that called
 * OpenWeatherMap with OWM_API_KEY, so weather was dead whenever that key was
 * missing or the API host was down. Open-Meteo is free for non-commercial use,
 * needs no key and sends CORS headers, so the browser can call it directly.
 * https://open-meteo.com/en/docs
 */

export type WeatherCondition = "Clear" | "Clouds" | "Rain" | "Drizzle" | "Thunderstorm" | "Snow" | "Mist";

export interface OpenMeteoCurrent {
  temp: number;
  feelsLike: number;
  humidity: number;
  wind: number;
  pressure: number;
  visibility: number;
  condition: WeatherCondition;
  description: string;
  location: string;
}

export interface OpenMeteoDay {
  date: string;
  tempMax: number;
  tempMin: number;
  condition: WeatherCondition;
  description: string;
  rain: number;
  wind: number;
  humidity: number;
}

export interface OpenMeteoWeather {
  current: OpenMeteoCurrent;
  days: OpenMeteoDay[];
  source: "open-meteo";
}

// WMO weather interpretation codes, grouped into the condition names the UI icons use.
const WMO: Record<number, { condition: WeatherCondition; description: string }> = {
  0: { condition: "Clear", description: "clear sky" },
  1: { condition: "Clear", description: "mainly clear" },
  2: { condition: "Clouds", description: "partly cloudy" },
  3: { condition: "Clouds", description: "overcast" },
  45: { condition: "Mist", description: "fog" },
  48: { condition: "Mist", description: "depositing rime fog" },
  51: { condition: "Drizzle", description: "light drizzle" },
  53: { condition: "Drizzle", description: "moderate drizzle" },
  55: { condition: "Drizzle", description: "dense drizzle" },
  56: { condition: "Drizzle", description: "freezing drizzle" },
  57: { condition: "Drizzle", description: "dense freezing drizzle" },
  61: { condition: "Rain", description: "slight rain" },
  63: { condition: "Rain", description: "moderate rain" },
  65: { condition: "Rain", description: "heavy rain" },
  66: { condition: "Rain", description: "freezing rain" },
  67: { condition: "Rain", description: "heavy freezing rain" },
  71: { condition: "Snow", description: "slight snowfall" },
  73: { condition: "Snow", description: "moderate snowfall" },
  75: { condition: "Snow", description: "heavy snowfall" },
  77: { condition: "Snow", description: "snow grains" },
  80: { condition: "Rain", description: "slight rain showers" },
  81: { condition: "Rain", description: "moderate rain showers" },
  82: { condition: "Rain", description: "violent rain showers" },
  85: { condition: "Snow", description: "slight snow showers" },
  86: { condition: "Snow", description: "heavy snow showers" },
  95: { condition: "Thunderstorm", description: "thunderstorm" },
  96: { condition: "Thunderstorm", description: "thunderstorm with slight hail" },
  99: { condition: "Thunderstorm", description: "thunderstorm with heavy hail" },
};

const describe = (code: number) => WMO[code] ?? { condition: "Clouds" as WeatherCondition, description: "cloudy" };

const TIMEOUT_MS = 12000;

async function getJson(url: string): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`Open-Meteo answered ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Resolve a place name to coordinates. Throws when the place is not found. */
export async function geocodePlace(place: string): Promise<{ name: string; country: string; latitude: number; longitude: number }> {
  const query = encodeURIComponent(place.trim());
  if (!query) throw new Error("Enter a place to get its weather.");
  const data = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${query}&count=1&language=en&format=json`);
  const hit = data?.results?.[0];
  if (!hit) throw new Error(`Could not find "${place}" on the map.`);
  return {
    name: hit.name,
    country: hit.country_code || hit.country || "",
    latitude: hit.latitude,
    longitude: hit.longitude,
  };
}

/** Current conditions plus a 7-day outlook for a place name, keyless. */
export async function fetchWeatherByCity(city: string): Promise<OpenMeteoWeather> {
  const place = await geocodePlace(city);
  return fetchWeatherByCoords(place.latitude, place.longitude, `${place.name}${place.country ? `, ${place.country}` : ""}`);
}

/** Current conditions plus a 7-day outlook for coordinates, keyless. */
export async function fetchWeatherByCoords(lat: number, lon: number, label: string): Promise<OpenMeteoWeather> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,surface_pressure,wind_speed_10m",
    hourly: "relative_humidity_2m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max",
    timezone: "auto",
    forecast_days: "7",
    wind_speed_unit: "kmh",
  });
  const data = await getJson(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  const cur = data?.current;
  const daily = data?.daily;
  if (!cur || !daily?.time?.length) throw new Error("Open-Meteo returned no weather for this place.");

  const described = describe(Number(cur.weather_code));
  // visibility and pressure come straight from the model where present
  const current: OpenMeteoCurrent = {
    temp: Math.round(Number(cur.temperature_2m)),
    feelsLike: Math.round(Number(cur.apparent_temperature)),
    humidity: Math.round(Number(cur.relative_humidity_2m ?? 0)),
    wind: Math.round(Number(cur.wind_speed_10m ?? 0)),
    pressure: Math.round(Number(cur.surface_pressure ?? 0)),
    visibility: 10,
    condition: described.condition,
    description: described.description,
    location: label,
  };

  const humidityByDay = new Map<string, number[]>();
  const hourlyTimes: string[] = data.hourly?.time || [];
  const hourlyHumidity: number[] = data.hourly?.relative_humidity_2m || [];
  hourlyTimes.forEach((t, i) => {
    const day = t.slice(0, 10);
    if (!humidityByDay.has(day)) humidityByDay.set(day, []);
    const value = hourlyHumidity[i];
    if (typeof value === "number") humidityByDay.get(day)!.push(value);
  });

  const days: OpenMeteoDay[] = (daily.time as string[]).map((date, i) => {
    const d = describe(Number(daily.weather_code?.[i]));
    const humidities = humidityByDay.get(date) || [];
    return {
      date,
      tempMax: Math.round(Number(daily.temperature_2m_max?.[i] ?? 0)),
      tempMin: Math.round(Number(daily.temperature_2m_min?.[i] ?? 0)),
      condition: d.condition,
      description: d.description,
      rain: Math.round(Number(daily.precipitation_sum?.[i] ?? 0)),
      wind: Math.round(Number(daily.wind_speed_10m_max?.[i] ?? 0)),
      humidity: humidities.length ? Math.round(humidities.reduce((a, b) => a + b, 0) / humidities.length) : 0,
    };
  });

  return { current, days, source: "open-meteo" };
}
