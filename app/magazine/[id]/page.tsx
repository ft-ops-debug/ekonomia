'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Loader2, AlertCircle, RefreshCw } from 'lucide-react'
import MagazineViewer from '@/components/MagazineViewer'
import VoteButton from '@/components/VoteButton'
import CommentSection from '@/components/CommentSection'
import { createClient } from '@/lib/supabase/client'
import type { Magazine } from '@/lib/types'

export default function MagazinePage() {
  const params = useParams()
  const router = useRouter()
  const [magazine, setMagazine] = useState<Magazine | null>(null)
  const [voteCount, setVoteCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  const fetchMagazine = useCallback(async () => {
    if (!params.id) return

    setLoading(true)
    setError(null)

    try {
      const { data, error: fetchError } = await supabase
        .from('magazines')
        .select('*')
        .eq('id', params.id)
        .single()

      if (fetchError) {
        if (fetchError.code === 'PGRST116') {
          // Record not found
          setError('Revista nuk u gjet')
        } else {
          throw new Error('Nuk mund te ngarkohet revista')
        }
        setLoading(false)
        return
      }

      if (!data) {
        setError('Revista nuk u gjet')
        setLoading(false)
        return
      }

      const { count } = await supabase
        .from('votes')
        .select('*', { count: 'exact', head: true })
        .eq('magazine_id', params.id)

      setMagazine(data)
      setVoteCount((count || 0) + (data.vote_offset || 0))
    } catch (err) {
      console.error('Error fetching magazine:', err)
      setError(err instanceof Error ? err.message : 'Ndodhi nje gabim i papritur')
    } finally {
      setLoading(false)
    }
  }, [params.id, supabase])

  useEffect(() => {
    fetchMagazine()
  }, [fetchMagazine])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-animated-gradient bg-grid-pattern relative overflow-hidden">
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          <div className="floating-orb floating-orb-1" />
          <div className="floating-orb floating-orb-2" />
          <div className="floating-orb floating-orb-3" />
        </div>
        <div className="relative z-10">
          <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-animated-gradient bg-grid-pattern relative overflow-hidden">
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          <div className="floating-orb floating-orb-1" />
          <div className="floating-orb floating-orb-2" />
          <div className="floating-orb floating-orb-3" />
        </div>
        <div className="relative z-10 text-center px-4">
          <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl p-8 shadow-lg max-w-md mx-auto">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{error}</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">Provo te ngarkosh perseri ose kthehu ne faqen kryesore</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={fetchMagazine}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-full font-medium hover:bg-blue-700 transition-colors"
              >
                <RefreshCw className="w-5 h-5" />
                Provo perseri
              </button>
              <button
                onClick={() => router.push('/')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                Kthehu
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!magazine) {
    return null
  }

  return (
    <div className="min-h-screen py-8 bg-animated-gradient bg-grid-pattern relative overflow-hidden">
      {/* Floating orbs background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="floating-orb floating-orb-1" />
        <div className="floating-orb floating-orb-2" />
        <div className="floating-orb floating-orb-3" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="animate-fade-in-down mb-8">
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-2 px-4 py-2 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-full text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-white dark:hover:bg-gray-800 transition-all mb-6 shadow-lg"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Kthehu</span>
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                {magazine.title}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                nga <span className="font-medium text-gray-900 dark:text-white">{magazine.author}</span>
              </p>
            </div>

            <VoteButton magazineId={magazine.id} initialVoteCount={voteCount} />
          </div>
        </div>

        <div className="animate-fade-in-up animation-delay-100 mb-12">
          <MagazineViewer url={magazine.pdf_url} />
        </div>

        <div className="animate-fade-in-up animation-delay-200">
          <CommentSection magazineId={magazine.id} />
        </div>
      </div>
    </div>
  )
}
