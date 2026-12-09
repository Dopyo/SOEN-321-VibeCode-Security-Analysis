import { Cloud, Droplets, Eye, Gauge, MapPin, Navigation, Sunrise, Sunset, Thermometer, Wind } from 'lucide-react'
import { degreesToCompass, unitLabels, type WeatherData } from '@/lib/weather'
import { ConditionIcon } from './condition-icon'
import { MetricTile } from './metric-tile'

function TemperatureRange({ data }: { data: WeatherData }) {
  const span = data.tempMax - data.tempMin
  const position = span > 0 ? ((data.temp - data.tempMin) / span) * 100 : 50
  const clamped = Math.min(100, Math.max(0, position))

  return (
    <div className="flex flex-col gap-2">
      <div className="relative h-1.5 rounded-full bg-secondary">
        <div className="absolute inset-y-0 left-0 rounded-full bg-primary/40" style={{ width: `${clamped}%` }} />
        <div
          className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-warm"
          style={{ left: `${clamped}%` }}
          aria-hidden="true"
        />
      </div>
      <div className="flex justify-between font-mono text-xs text-muted-foreground">
        <span>L {Math.round(data.tempMin)}°</span>
        <span>H {Math.round(data.tempMax)}°</span>
      </div>
    </div>
  )
}

export function CurrentConditions({ data }: { data: WeatherData }) {
  const labels = unitLabels[data.units]

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <section
        aria-labelledby="location-heading"
        className="flex flex-col justify-between gap-8 rounded-2xl border bg-card p-6 lg:col-span-2"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="location-heading" className="text-2xl font-semibold text-balance text-foreground">
              {data.city}
              {data.country ? <span className="text-muted-foreground">, {data.country}</span> : null}
            </h2>
            <p className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
              <MapPin className="size-3.5" aria-hidden="true" />
              {data.coords.lat.toFixed(2)}, {data.coords.lon.toFixed(2)} · Local {data.localTime}
            </p>
          </div>
          <ConditionIcon condition={data.condition} isDay={data.isDay} className="size-12 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
        </div>

        <div className="flex flex-col gap-2">
          <p className="flex items-start font-mono leading-none text-foreground">
            <span className="text-8xl font-medium tracking-tighter">{Math.round(data.temp)}</span>
            <span className="mt-2 text-3xl text-warm">{labels.temp}</span>
          </p>
          <p className="text-lg capitalize text-foreground">{data.description}</p>
          <p className="text-sm text-muted-foreground">
            Feels like <span className="font-mono text-foreground">{Math.round(data.feelsLike)}°</span>
          </p>
        </div>

        <TemperatureRange data={data} />
      </section>

      <section aria-label="Detailed conditions" className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:col-span-3">
        <MetricTile
          icon={Wind}
          label="Wind"
          value={data.windSpeed.toFixed(1)}
          unit={labels.speed}
          detail={
            <span className="flex items-center gap-1.5">
              <Navigation
                className="size-3.5 text-primary"
                style={{ transform: `rotate(${(data.windDeg + 180) % 360}deg)` }}
                aria-hidden="true"
              />
              From {degreesToCompass(data.windDeg)}
              {data.windGust ? ` · gusts ${data.windGust.toFixed(1)}` : ''}
            </span>
          }
        />
        <MetricTile icon={Droplets} label="Humidity" value={String(data.humidity)} unit="%" />
        <MetricTile icon={Thermometer} label="Feels like" value={String(Math.round(data.feelsLike))} unit={labels.temp} />
        <MetricTile icon={Gauge} label="Pressure" value={String(data.pressure)} unit="hPa" />
        <MetricTile
          icon={Eye}
          label="Visibility"
          value={data.visibility == null ? '—' : data.visibility.toFixed(1)}
          unit={data.visibility == null ? undefined : labels.distance}
        />
        <MetricTile icon={Cloud} label="Cloud cover" value={String(data.cloudiness)} unit="%" />
        <MetricTile icon={Sunrise} label="Sunrise" value={data.sunrise} detail="Local time" />
        <MetricTile icon={Sunset} label="Sunset" value={data.sunset} detail="Local time" />
        <MetricTile icon={Thermometer} label="Observed" value={data.observedAt} detail="Last station update" />
      </section>
    </div>
  )
}
