'use client'

import MagazineCard from './MagazineCard'
import type { Magazine } from '@/lib/types'

interface MagazineGridProps {
  magazines: Magazine[]
}

export default function MagazineGrid({ magazines }: MagazineGridProps) {
  if (magazines.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-500 dark:text-gray-400 text-lg">
          Nuk ka revista ende.
        </p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
      {magazines.map((magazine) => (
        <MagazineCard key={magazine.id} magazine={magazine} />
      ))}
    </div>
  )
}
