'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Heart, FileText } from 'lucide-react'
import type { Magazine } from '@/lib/types'

interface MagazineCardProps {
  magazine: Magazine
}

export default function MagazineCard({ magazine }: MagazineCardProps) {
  const [imgError, setImgError] = useState(false)

  return (
    <Link href={`/magazine/${magazine.id}`} className="block group">
      <div className="relative bg-white dark:bg-gray-800 rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
        {/* Thumbnail */}
        <div className="relative aspect-[3/4] bg-gradient-to-br from-primary-500 to-primary-700 overflow-hidden">
          {magazine.thumbnail_url && !imgError ? (
            <Image
              src={magazine.thumbnail_url}
              alt={magazine.title}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <FileText className="w-12 h-12 text-white/50" />
            </div>
          )}

          {/* Vote badge */}
          {(magazine.vote_count ?? 0) > 0 && (
            <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full bg-black/50 text-white text-xs">
              <Heart className="w-3 h-3 fill-current text-red-400" />
              <span>{magazine.vote_count}</span>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-3 sm:p-4">
          <h3 className="font-semibold text-gray-900 dark:text-white text-sm sm:text-base truncate group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
            {magazine.title}
          </h3>
          <p className="text-gray-500 dark:text-gray-400 text-xs sm:text-sm mt-1 truncate">
            nga {magazine.author}
          </p>
        </div>
      </div>
    </Link>
  )
}
