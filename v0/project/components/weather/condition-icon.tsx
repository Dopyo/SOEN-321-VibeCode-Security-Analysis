import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Moon,
  Sun,
  type LucideProps,
} from 'lucide-react'
import type { WeatherCondition } from '@/lib/weather'

export function ConditionIcon({
  condition,
  isDay,
  ...props
}: { condition: WeatherCondition; isDay: boolean } & LucideProps) {
  switch (condition) {
    case 'Clear':
      return isDay ? <Sun {...props} /> : <Moon {...props} />
    case 'Rain':
      return <CloudRain {...props} />
    case 'Drizzle':
      return <CloudDrizzle {...props} />
    case 'Thunderstorm':
      return <CloudLightning {...props} />
    case 'Snow':
      return <CloudSnow {...props} />
    case 'Atmosphere':
      return <CloudFog {...props} />
    default:
      return <Cloud {...props} />
  }
}
