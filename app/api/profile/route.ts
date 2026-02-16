import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// GET - Fetch user profile (public, no auth needed)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 })
    }

    const supabase = createClient(supabaseUrl, supabaseKey)

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (error && error.code !== 'PGRST116') {
      console.error('Profile fetch error:', error)
      return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500 })
    }

    return NextResponse.json({ profile: profile || null })
  } catch (err) {
    console.error('Profile GET error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// POST - Create or update profile (requires auth)
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { userId, displayName, showRealName, accessToken } = body

    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 })
    }

    // Create client with user's access token for RLS
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: {
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {}
      }
    })

    // Verify the user matches the token
    if (accessToken) {
      const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken)
      if (authError || !user || user.id !== userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
    }

    // Check if profile exists
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', userId)
      .single()

    let result
    if (existingProfile) {
      // Update existing profile
      result = await supabase
        .from('profiles')
        .update({
          display_name: displayName || null,
          show_real_name: showRealName ?? false,
        })
        .eq('user_id', userId)
        .select()
        .single()
    } else {
      // Create new profile
      result = await supabase
        .from('profiles')
        .insert({
          user_id: userId,
          display_name: displayName || null,
          show_real_name: showRealName ?? false,
        })
        .select()
        .single()
    }

    if (result.error) {
      console.error('Profile save error:', result.error)
      return NextResponse.json({ error: 'Failed to save profile', details: result.error.message }, { status: 500 })
    }

    return NextResponse.json({ profile: result.data })
  } catch (err) {
    console.error('Profile POST error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
