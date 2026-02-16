'use client'

import Link from 'next/link'
import { Trophy, Heart } from 'lucide-react'
import type { Magazine } from '@/lib/types'

interface TopVotedProps {
  magazines: Magazine[]
}

export default function TopVoted({ magazines }: TopVotedProps) {
  const topMagazines = [...magazines]
    .sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0))
    .slice(0, 5)

  if (topMagazines.length === 0 || topMagazines.every(m => !m.vote_count)) {
    return null
  }

  const getMedalColor = (index: number) => {
    switch (index) {
      case 0: return 'text-yellow-500'
      case 1: return 'text-gray-400'
      case 2: return 'text-amber-600'
      default: return 'text-gray-300 dark:text-gray-600'
    }
  }

  return (
    <section className="mt-16">
      <div className="flex items-center gap-3 mb-6">
        <Trophy className="w-6 h-6 text-yellow-500" />
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">Me te votuarat</h2>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {topMagazines.map((magazine, index) => (
          <Link
            key={magazine.id}
            href={`/magazine/${magazine.id}`}
            className="flex items-center gap-4 p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors border-b border-gray-200 dark:border-gray-700 last:border-0"
          >
            <div className={`text-2xl font-bold w-8 ${getMedalColor(index)}`}>
              {index + 1}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-gray-900 dark:text-white truncate">{magazine.title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">nga {magazine.author}</p>
            </div>
            <div className="flex items-center gap-1.5 text-primary-600 dark:text-primary-400">
              <Heart className="w-4 h-4 fill-current" />
              <span className="font-medium">{magazine.vote_count || 0}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
