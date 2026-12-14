'use client'

import Link from 'next/link'
import { Moon, Sun, Apple } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'

export function Navbar({ fruitcount = true }: { fruitcount?: boolean }) {
  const [isDark, setIsDark] = useState(true)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const isDarkMode = document.documentElement.classList.contains('dark') ||
      (!document.documentElement.classList.contains('light') &&
        window.matchMedia('(prefers-color-scheme: dark)').matches)
    setIsDark(isDarkMode)
  }, [])

  const toggleTheme = () => {
    if (!mounted) return
    if (isDark) {
      document.documentElement.classList.remove('dark')
      document.documentElement.classList.add('light')
    } else {
      document.documentElement.classList.remove('light')
      document.documentElement.classList.add('dark')
    }
    setIsDark(!isDark)
  }

  if (!mounted) return null

  return (
    <nav className={`${fruitcount ? 'studio-nav ' : ''}sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-sm`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        {/* Logo and Name */}
        <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <div className={`${fruitcount ? 'studio-brand-icon' : 'bg-gradient-to-br from-primary to-accent'} w-8 h-8 rounded-lg flex items-center justify-center`}>
            {fruitcount ? <Apple className="size-5 text-white" /> : <span className="font-bold text-white text-sm">AI</span>}
          </div>
          <span className="font-bold text-lg hidden sm:inline">{fruitcount ? <>FruitCount <span className="studio-title-accent">AI</span></> : 'AI Lab'}</span>
        </Link>

        {/* Keep the working FruitCount tools visible on small screens too. */}
        <div className="flex items-center gap-1">
          <Link href="/playground">
            <Button variant="ghost" size="sm">Playground</Button>
          </Link>
          <Link href="/compare">
            <Button variant="ghost" size="sm">So sánh model</Button>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="rounded-lg"
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
        </div>
      </div>
    </nav>
  )
}
