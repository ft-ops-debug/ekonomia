import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const token_hash = requestUrl.searchParams.get('token_hash')
  const type = requestUrl.searchParams.get('type')

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.redirect(new URL('/auth/error?message=config', requestUrl.origin))
  }

  const supabase = createClient(supabaseUrl, supabaseKey)

  // Handle email confirmation with token_hash (magic link style)
  if (token_hash && type === 'email') {
    const { error } = await supabase.auth.verifyOtp({
      token_hash,
      type: 'email',
    })

    if (error) {
      console.error('Email verification error:', error)
      return NextResponse.redirect(new URL('/auth/error?message=verification', requestUrl.origin))
    }

    return NextResponse.redirect(new URL('/auth/success', requestUrl.origin))
  }

  // Handle OAuth or code exchange
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (error) {
      console.error('Code exchange error:', error)
      return NextResponse.redirect(new URL('/auth/error?message=exchange', requestUrl.origin))
    }

    return NextResponse.redirect(new URL('/auth/success', requestUrl.origin))
  }

  // No valid parameters
  return NextResponse.redirect(new URL('/', requestUrl.origin))
}
