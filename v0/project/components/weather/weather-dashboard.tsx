'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { CircleAlert, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Units, WeatherData } from '@/lib/weather'
import { CurrentConditions } from './current-conditions'
import { SearchBar } from './search-bar'

class FetchError extends Error {}

async function fetcher(url: string): Promise<WeatherData> {
  const res = await fetch(url)
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new FetchError(body?.error ?? 'Something went wrong.')
  return body as WeatherData
}

function UnitToggle({ units, onChange }: { units: Units; onChange: (u: Units) => void }) {
  const options: { value: Units; label: string }[] = [
    { value: 'metric', label: '°C' },
    { value: 'imperial', label: '°F' },
  ]
  return (
    <div role="radiogroup" aria-label="Temperature units" className="flex rounded-lg border bg-card p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={units === o.value}
          onClick={() => onChange(o.value)}
          className="rounded-md px-3 py-1.5 font-mono text-sm text-muted-foreground transition-colors hover:text-foreground aria-checked:bg-primary aria-checked:text-primary-foreground"
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function LoadingState() {
  return (
    <div className="grid gap-4 lg:grid-cols-5" aria-busy="true" aria-label="Loading weather">
      <div className="h-96 animate-pulse rounded-2xl border bg-card lg:col-span-2" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:col-span-3">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl border bg-card" />
        ))}
      </div>
    </div>
  )
}

export function WeatherDashboard() {
  const [city, setCity] = useState('London')
  const [units, setUnits] = useState<Units>('metric')
  const [recent, setRecent] = useState<string[]>(['London'])

  const { data, error, isLoading, isValidating, mutate } = useSWR<WeatherData, FetchError>(
    `/api/weather?city=${encodeURIComponent(city)}&units=${units}`,
    fetcher,
    { keepPreviousData: true, revalidateOnFocus: false, shouldRetryOnError: false },
  )

  function handleSearch(next: string) {
    setCity(next)
    setRecent((prev) => [next, ...prev.filter((c) => c.toLowerCase() !== next.toLowerCase())].slice(0, 6))
  }

  const showError = error && !isValidating

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-8 px-4 py-8 md:px-8 md:py-12">
      <header className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="font-mono text-xs tracking-widest text-primary uppercase">Weather Station</p>
            <h1 className="text-3xl font-semibold text-balance text-foreground">Current conditions</h1>
          </div>
          <div className="flex items-center gap-2">
            <UnitToggle units={units} onChange={setUnits} />
            <Button
              variant="outline"
              size="icon"
              className="size-10"
              onClick={() => mutate()}
              disabled={isValidating}
              aria-label="Refresh weather"
            >
              <RefreshCw className={isValidating ? 'size-4 animate-spin' : 'size-4'} aria-hidden="true" />
            </Button>
          </div>
        </div>

        <SearchBar onSearch={handleSearch} isLoading={isValidating} />

        {recent.length > 0 ? (
          <nav aria-label="Recent searches" className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Recent</span>
            {recent.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCity(c)}
                aria-current={c.toLowerCase() === city.toLowerCase() ? 'true' : undefined}
                className="rounded-full border bg-card px-3 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground aria-[current=true]:border-primary aria-[current=true]:text-foreground"
              >
                {c}
              </button>
            ))}
          </nav>
        ) : null}
      </header>

      <div aria-live="polite">
        {showError ? (
          <div role="alert" className="mb-4 flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground">
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
            <p className="leading-relaxed">{error.message}</p>
          </div>
        ) : null}

        {data ? (
          <div className={isValidating ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <CurrentConditions data={data} />
          </div>
        ) : isLoading ? (
          <LoadingState />
        ) : null}
      </div>

      <footer className="mt-auto text-xs text-muted-foreground">Data from OpenWeather · refreshed every 5 minutes</footer>
    </main>
  )
}
