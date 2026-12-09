'use client'

import { useState, type FormEvent } from 'react'
import { LoaderCircle, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function SearchBar({ onSearch, isLoading }: { onSearch: (city: string) => void; isLoading: boolean }) {
  const [value, setValue] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const city = value.trim()
    if (city) onSearch(city)
  }

  return (
    <form onSubmit={handleSubmit} role="search" className="flex w-full items-center gap-2">
      <label htmlFor="city-search" className="sr-only">
        City name
      </label>
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          id="city-search"
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Search a city, e.g. Tokyo or Paris, FR"
          maxLength={100}
          autoComplete="off"
          className="h-11 w-full rounded-lg border border-input bg-card pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        />
      </div>
      <Button type="submit" size="lg" className="h-11 px-5" disabled={isLoading || !value.trim()}>
        {isLoading ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
        <span>Search</span>
      </Button>
    </form>
  )
}
