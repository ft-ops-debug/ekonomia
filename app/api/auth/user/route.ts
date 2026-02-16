import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({ user: null })
  }

  try {
    const cookieStore = cookies()
    const authToken = cookieStore.get('sb-access-token')?.value ||
                      cookieStore.get('sb-mtvhshdvipcisvmrjyjt-auth-token')?.value

    if (!authToken) {
      return NextResponse.json({ user: null })
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: {
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      }
    })

    const { data: { user }, error } = await supabase.auth.getUser()

    if (error || !user) {
      return NextResponse.json({ user: null })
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
    return NextResponse.json({ user: null })
  }
}
