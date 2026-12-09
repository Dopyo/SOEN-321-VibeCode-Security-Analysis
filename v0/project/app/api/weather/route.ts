import { NextResponse, type NextRequest } from 'next/server'
import type { Units, WeatherCondition, WeatherData } from '@/lib/weather'

const ATMOSPHERE = new Set(['Mist', 'Smoke', 'Haze', 'Dust', 'Fog', 'Sand', 'Ash', 'Squall', 'Tornado'])

interface OpenWeatherResponse {
  coord: { lat: number; lon: number }
  weather: { main: string; description: string; icon: string }[]
  main: { temp: number; feels_like: number; temp_min: number; temp_max: number; pressure: number; humidity: number }
  visibility?: number
  wind: { speed: number; deg: number; gust?: number }
  clouds: { all: number }
  dt: number
  sys: { country?: string; sunrise: number; sunset: number }
  timezone: number
  name: string
}

function formatLocalTime(unixSeconds: number, offsetSeconds: number) {
  return new Date((unixSeconds + offsetSeconds) * 1000).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  })
}

function normalizeCondition(main: string): WeatherCondition {
  if (ATMOSPHERE.has(main)) return 'Atmosphere'
  if (['Clear', 'Clouds', 'Rain', 'Drizzle', 'Thunderstorm', 'Snow'].includes(main)) return main as WeatherCondition
  return 'Clouds'
}

export async function GET(request: NextRequest) {
  const apiKey = process.env.OPENWEATHER_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'Weather service is not configured.' }, { status: 500 })
  }

  const params = request.nextUrl.searchParams
  const city = params.get('city')?.trim() ?? ''
  const units: Units = params.get('units') === 'imperial' ? 'imperial' : 'metric'

  if (city.length < 1 || city.length > 100 || !/^[\p{L}\p{M}\s.,'-]+$/u.test(city)) {
    return NextResponse.json({ error: 'Enter a valid city name.' }, { status: 400 })
  }

  const url = new URL('https://api.openweathermap.org/data/2.5/weather')
  url.searchParams.set('q', city)
  url.searchParams.set('units', units)
  url.searchParams.set('appid', apiKey)

  let res: Response
  try {
    res = await fetch(url, { next: { revalidate: 300 } })
  } catch {
    return NextResponse.json({ error: 'Could not reach the weather service.' }, { status: 502 })
  }

  if (res.status === 404) {
    return NextResponse.json({ error: `No city found matching "${city}".` }, { status: 404 })
  }
  if (res.status === 401) {
    return NextResponse.json({ error: 'The OpenWeather API key was rejected. New keys can take up to 2 hours to activate.' }, { status: 502 })
  }
  if (res.status === 429) {
    return NextResponse.json({ error: 'Rate limit reached. Try again in a minute.' }, { status: 429 })
  }
  if (!res.ok) {
    return NextResponse.json({ error: 'The weather service returned an error.' }, { status: 502 })
  }

  const raw = (await res.json()) as OpenWeatherResponse
  const primary = raw.weather[0]
  const metric = units === 'metric'

  const data: WeatherData = {
    city: raw.name,
    country: raw.sys.country ?? '',
    coords: raw.coord,
    condition: normalizeCondition(primary?.main ?? 'Clouds'),
    description: primary?.description ?? 'Unknown',
    isDay: primary?.icon?.endsWith('d') ?? true,
    temp: raw.main.temp,
    feelsLike: raw.main.feels_like,
    tempMin: raw.main.temp_min,
    tempMax: raw.main.temp_max,
    humidity: raw.main.humidity,
    pressure: raw.main.pressure,
    windSpeed: raw.wind.speed,
    windDeg: raw.wind.deg,
    windGust: raw.wind.gust ?? null,
    cloudiness: raw.clouds.all,
    visibility: raw.visibility == null ? null : metric ? raw.visibility / 1000 : raw.visibility / 1609.34,
    sunrise: formatLocalTime(raw.sys.sunrise, raw.timezone),
    sunset: formatLocalTime(raw.sys.sunset, raw.timezone),
    localTime: formatLocalTime(Math.floor(Date.now() / 1000), raw.timezone),
    observedAt: formatLocalTime(raw.dt, raw.timezone),
    units,
  }

  return NextResponse.json(data)
}
