'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { BookOpen, Sparkles, Trophy, Heart, AlertCircle, RefreshCw } from 'lucide-react'

function SafeImage({ src, alt, fill, className }: { src: string; alt: string; fill?: boolean; className?: string }) {
  const [error, setError] = useState(false)

  if (error || !src) {
    return null
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill={fill}
      className={className}
      onError={() => setError(true)}
    />
  )
}

interface Magazine {
  id: string
  title: string
  author: string
  pdf_url: string
  thumbnail_url: string | null
  created_at: string
  vote_count: number
}

export default function Home() {
  const [magazines, setMagazines] = useState<Magazine[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = async () => {
    setLoading(true)
    setError(null)

    try {
      // Use API route instead of direct Supabase client
      // Add cache-busting to ensure fresh data
      const response = await fetch('/api/magazines', {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache'
        }
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || 'Gabim gjate ngarkimit te revistave')
      }

      const data = await response.json()

      if (!data.magazines || data.magazines.length === 0) {
        setMagazines([])
        setLoading(false)
        return
      }

      setMagazines(data.magazines)
    } catch (err) {
      console.error('Error fetching data:', err)
      setError(err instanceof Error ? err.message : 'Ndodhi nje gabim i papritur')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()

    // Refetch when page becomes visible again (e.g., returning from admin panel)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchData()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  const topVoted = [...magazines]
    .sort((a, b) => b.vote_count - a.vote_count)
    .slice(0, 3)

  return (
    <div className="min-h-screen bg-animated-gradient bg-grid-pattern relative overflow-hidden">
      {/* Floating orbs background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="floating-orb floating-orb-1" />
        <div className="floating-orb floating-orb-2" />
        <div className="floating-orb floating-orb-3" />
      </div>

      {/* Content */}
      <div className="relative z-10">
        {/* Hero */}
        <div className="relative py-24 text-center px-4">
          <div className="animate-fade-in-down">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-full text-blue-600 dark:text-blue-400 text-sm font-medium mb-6 shadow-lg shadow-blue-500/10">
              <Sparkles className="w-4 h-4" />
              Koleksioni dixhital
            </div>
          </div>

          <h1 className="animate-fade-in-down animation-delay-100 text-5xl md:text-7xl font-bold text-gray-900 dark:text-white mb-6">
            Revistat e{' '}
            <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              XII-6
            </span>
          </h1>

          <p className="animate-fade-in-down animation-delay-200 text-lg md:text-xl text-gray-600 dark:text-gray-300 max-w-lg mx-auto mb-8">
            Eksploro koleksionin e revistave te krijuara nga nxenesit e klases XII-6
          </p>

          {/* Stats */}
          <div className="animate-fade-in-up animation-delay-300 flex justify-center gap-8 md:gap-12">
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">{magazines.length}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Revista</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
                {magazines.reduce((sum, m) => sum + m.vote_count, 0)}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Vota</div>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 pb-20">
          {/* Top Voted Section */}
          {!loading && topVoted.length > 0 && topVoted[0].vote_count > 0 && (
            <div className="animate-fade-in-up animation-delay-300 mb-16">
              <div className="flex items-center gap-3 mb-8">
                <div className="p-2.5 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl shadow-lg shadow-yellow-500/30">
                  <Trophy className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Me te votuarat
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {topVoted.map((magazine, index) => (
                  <Link
                    key={magazine.id}
                    href={`/magazine/${magazine.id}`}
                    className="group"
                  >
                    <div className={`relative bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl overflow-hidden border-2 ${
                      index === 0
                        ? 'border-yellow-400 shadow-lg shadow-yellow-500/20'
                        : index === 1
                          ? 'border-gray-300 dark:border-gray-500 shadow-lg shadow-gray-500/10'
                          : 'border-amber-600 shadow-lg shadow-amber-500/20'
                    } hover:shadow-2xl hover:-translate-y-2 transition-all duration-300`}>
                      {/* Rank Badge */}
                      <div className={`absolute top-4 left-4 z-10 w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg shadow-lg ${
                        index === 0
                          ? 'bg-gradient-to-br from-yellow-400 to-orange-500 text-white'
                          : index === 1
                            ? 'bg-gradient-to-br from-gray-300 to-gray-400 text-gray-700'
                            : 'bg-gradient-to-br from-amber-600 to-amber-700 text-white'
                      }`}>
                        {index + 1}
                      </div>

                      <div className="flex items-center gap-4 p-5">
                        <div className="w-20 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl overflow-hidden flex-shrink-0 relative shadow-lg">
                          {magazine.thumbnail_url ? (
                            <SafeImage
                              src={magazine.thumbnail_url}
                              alt={magazine.title}
                              fill
                              className="object-cover group-hover:scale-110 transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-white text-2xl font-bold">
                              {magazine.title.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-lg text-gray-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                            {magazine.title}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                            nga {magazine.author}
                          </p>
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-50 dark:bg-red-900/30 rounded-full text-sm font-semibold text-red-500">
                            <Heart className="w-4 h-4 fill-current" />
                            <span>{magazine.vote_count} vota</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* All Magazines */}
          <div className="animate-fade-in-up animation-delay-400">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-2.5 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl shadow-lg shadow-blue-500/30">
                <BookOpen className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Te gjitha revistat
                <span className="ml-2 text-base font-normal text-gray-500 dark:text-gray-400">
                  ({magazines.length})
                </span>
              </h2>
            </div>

            {loading ? (
              <div className="text-center py-20">
                <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="mt-4 text-gray-500 dark:text-gray-400">Duke ngarkuar revistat...</p>
              </div>
            ) : error ? (
              <div className="text-center py-20">
                <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <AlertCircle className="w-10 h-10 text-red-500" />
                </div>
                <p className="text-red-600 dark:text-red-400 text-lg mb-4">{error}</p>
                <button
                  onClick={fetchData}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-full font-medium hover:bg-blue-700 transition-colors"
                >
                  <RefreshCw className="w-5 h-5" />
                  Provo perseri
                </button>
              </div>
            ) : magazines.length === 0 ? (
              <div className="animate-fade-in text-center py-20">
                <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="w-10 h-10 text-gray-400" />
                </div>
                <p className="text-gray-500 dark:text-gray-400 text-lg">Nuk ka revista ende.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {magazines.map((magazine, index) => (
                  <Link
                    key={magazine.id}
                    href={`/magazine/${magazine.id}`}
                    className="animate-fade-in-up group"
                    style={{ animationDelay: `${500 + index * 80}ms` }}
                  >
                    <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl overflow-hidden border border-gray-200/50 dark:border-gray-700/50 shadow-lg shadow-gray-200/50 dark:shadow-none hover:shadow-2xl hover:shadow-blue-500/20 hover:-translate-y-3 hover:scale-[1.02] transition-all duration-300">
                      <div className="aspect-[3/4] bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 relative overflow-hidden">
                        {magazine.thumbnail_url ? (
                          <SafeImage
                            src={magazine.thumbnail_url}
                            alt={magazine.title}
                            fill
                            className="object-cover group-hover:scale-110 transition-transform duration-700"
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-white text-6xl font-bold opacity-80">
                              {magazine.title.charAt(0)}
                            </span>
                          </div>
                        )}
                        {/* Vote count badge */}
                        <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1 bg-black/60 backdrop-blur-sm rounded-full text-white text-sm font-medium">
                          <Heart className="w-3.5 h-3.5 fill-current text-red-400" />
                          <span>{magazine.vote_count}</span>
                        </div>
                        {/* Gradient overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                        {/* View text on hover */}
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <span className="px-4 py-2 bg-white/90 dark:bg-gray-800/90 rounded-full text-sm font-medium text-gray-900 dark:text-white">
                            Shiko revisten
                          </span>
                        </div>
                      </div>
                      <div className="p-4">
                        <h3 className="font-bold text-gray-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          {magazine.title}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          nga {magazine.author}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
