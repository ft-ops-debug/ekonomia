import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({ user: null, isAdmin: false })
  }

  try {
    const { accessToken } = await request.json()

    if (!accessToken) {
      return NextResponse.json({ user: null, isAdmin: false })
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      }
    })

    const { data: { user }, error } = await supabase.auth.getUser(accessToken)

    if (error || !user) {
      return NextResponse.json({ user: null, isAdmin: false })
    }

    // Check if admin
    const { data: adminData } = await supabase
      .from('admins')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle()

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email
      },
      isAdmin: !!adminData
    })
  } catch (err) {
    console.error('Auth check error:', err)
    return NextResponse.json({ user: null, isAdmin: false })
  }
}
