import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Force dynamic rendering - never cache this route
export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({
      error: 'Missing configuration'
    }, { status: 500 })
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Fetch magazines
    const { data: magazinesData, error: magazinesError } = await supabase
      .from('magazines')
      .select('*')
      .order('created_at', { ascending: false })

    if (magazinesError) {
      return NextResponse.json({
        error: 'Failed to fetch magazines',
        details: magazinesError.message
      }, { status: 500 })
    }

    if (!magazinesData || magazinesData.length === 0) {
      return NextResponse.json({ magazines: [] })
    }

    // Fetch all votes in a single query
    const { data: votesData } = await supabase
      .from('votes')
      .select('magazine_id')

    // Count votes per magazine
    const voteCountMap = new Map<string, number>()
    if (votesData) {
      votesData.forEach((vote) => {
        const currentCount = voteCountMap.get(vote.magazine_id) || 0
        voteCountMap.set(vote.magazine_id, currentCount + 1)
      })
    }

    // Merge vote counts with magazines
    const magazinesWithVotes = magazinesData.map((magazine) => ({
      ...magazine,
      vote_count: (voteCountMap.get(magazine.id) || 0) + (magazine.vote_offset || 0)
    }))

    return NextResponse.json(
      { magazines: magazinesWithVotes },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
          'Pragma': 'no-cache',
          'Access-Control-Allow-Origin': '*'
        }
      }
    )
  } catch (err) {
    console.error('Magazines API error:', err)
    return NextResponse.json({
      error: 'Connection failed',
      details: err instanceof Error ? err.message : 'Unknown error'
    }, { status: 500 })
  }
}
