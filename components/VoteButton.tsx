'use client'

import { useState, useEffect } from 'react'
import { Heart, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface VoteButtonProps {
  magazineId: string
  initialVoteCount: number
}

export default function VoteButton({ magazineId, initialVoteCount }: VoteButtonProps) {
  const [hasVoted, setHasVoted] = useState(false)
  const [hasVotedOther, setHasVotedOther] = useState(false)
  const [votedMagazineTitle, setVotedMagazineTitle] = useState<string | null>(null)
  const [voteCount, setVoteCount] = useState(initialVoteCount)
  const [loading, setLoading] = useState(true)
  const [voting, setVoting] = useState(false)
  const [isAnimating, setIsAnimating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    const checkUserVote = async () => {
      const timeout = setTimeout(() => {
        setLoading(false)
      }, 3000)

      try {
        const { data: { user } } = await supabase.auth.getUser()

        if (user) {
          // Check if user has voted for ANY magazine
          const { data: allVotes, error: fetchError } = await supabase
            .from('votes')
            .select('id, magazine_id')
            .eq('user_id', user.id)

          if (!fetchError && allVotes && allVotes.length > 0) {
            const votedForThis = allVotes.some(v => v.magazine_id === magazineId)
            setHasVoted(votedForThis)

            if (!votedForThis) {
              // User voted for a different magazine
              setHasVotedOther(true)
              // Get the title of the magazine they voted for
              const { data: mag } = await supabase
                .from('magazines')
                .select('title')
                .eq('id', allVotes[0].magazine_id)
                .single()
              if (mag) {
                setVotedMagazineTitle(mag.title)
              }
            }
          }
        }
      } catch (err) {
        console.error('Error checking vote:', err)
      } finally {
        clearTimeout(timeout)
        setLoading(false)
      }
    }

    checkUserVote()
  }, [magazineId, supabase])

  const handleVote = async () => {
    if (voting) return

    setError(null)

    try {
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        window.location.href = '/login'
        return
      }

      // If user already voted for a different magazine, block
      if (hasVotedOther) {
        setError(`Ke votuar tashme per "${votedMagazineTitle || 'nje reviste tjeter'}". Mund te votosh vetem nje reviste.`)
        setTimeout(() => setError(null), 4000)
        return
      }

      setVoting(true)
      setIsAnimating(true)

      if (hasVoted) {
        const { error: deleteError } = await supabase
          .from('votes')
          .delete()
          .eq('magazine_id', magazineId)
          .eq('user_id', user.id)

        if (deleteError) {
          throw new Error('Nuk mund te hiqej vota')
        }

        setHasVoted(false)
        setHasVotedOther(false)
        setVotedMagazineTitle(null)
        setVoteCount((prev) => Math.max(0, prev - 1))
      } else {
        // Double-check server-side that user hasn't voted elsewhere
        const { data: existingVotes } = await supabase
          .from('votes')
          .select('id, magazine_id')
          .eq('user_id', user.id)

        if (existingVotes && existingVotes.length > 0) {
          setHasVotedOther(true)
          const { data: mag } = await supabase
            .from('magazines')
            .select('title')
            .eq('id', existingVotes[0].magazine_id)
            .single()
          if (mag) setVotedMagazineTitle(mag.title)
          throw new Error(`Ke votuar tashme per nje reviste tjeter. Mund te votosh vetem nje reviste.`)
        }

        const { error: insertError } = await supabase
          .from('votes')
          .insert({ magazine_id: magazineId, user_id: user.id })

        if (insertError) {
          throw new Error('Nuk mund te votohet')
        }

        setHasVoted(true)
        setVoteCount((prev) => prev + 1)
      }
    } catch (err) {
      console.error('Vote error:', err)
      setError(err instanceof Error ? err.message : 'Ndodhi nje gabim')
      setTimeout(() => setError(null), 4000)
    } finally {
      setVoting(false)
      setTimeout(() => setIsAnimating(false), 300)
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        onClick={handleVote}
        disabled={loading || voting}
        className={`flex items-center gap-2 px-6 py-3 rounded-full font-medium transition-all duration-300 active:scale-95 ${
          hasVoted
            ? 'bg-blue-600 text-white'
            : hasVotedOther
            ? 'bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
            : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
        } ${loading || voting ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {voting ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          <Heart
            className={`w-5 h-5 transition-transform duration-200 ${hasVoted ? 'fill-current' : ''} ${
              isAnimating ? 'scale-125' : 'scale-100'
            }`}
          />
        )}

        <span>{voting ? 'Duke votuar...' : hasVoted ? 'Votuar' : 'Voto'}</span>

        <span className={`px-2 py-0.5 rounded-full text-sm ${
          hasVoted ? 'bg-white/20' : 'bg-gray-200 dark:bg-gray-700'
        }`}>
          {voteCount}
        </span>
      </button>
      {hasVotedOther && !hasVoted && (
        <span className="text-amber-600 dark:text-amber-400 text-sm text-center">
          Ke votuar tashme per &quot;{votedMagazineTitle}&quot;
        </span>
      )}
      {error && (
        <span className="text-red-500 text-sm text-center">{error}</span>
      )}
    </div>
  )
}
