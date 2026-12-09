export type Units = 'metric' | 'imperial'

export type WeatherCondition =
  | 'Clear'
  | 'Clouds'
  | 'Rain'
  | 'Drizzle'
  | 'Thunderstorm'
  | 'Snow'
  | 'Atmosphere'

export interface WeatherData {
  city: string
  country: string
  coords: { lat: number; lon: number }
  condition: WeatherCondition
  description: string
  isDay: boolean
  temp: number
  feelsLike: number
  tempMin: number
  tempMax: number
  humidity: number
  pressure: number
  windSpeed: number
  windDeg: number
  windGust: number | null
  cloudiness: number
  visibility: number | null
  sunrise: string
  sunset: string
  localTime: string
  observedAt: string
  units: Units
}

export interface WeatherError {
  error: string
}

export const unitLabels = {
  metric: { temp: '°C', speed: 'm/s', distance: 'km' },
  imperial: { temp: '°F', speed: 'mph', distance: 'mi' },
} as const

const compassPoints = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']

export function degreesToCompass(deg: number) {
  return compassPoints[Math.round(deg / 22.5) % 16]
}
