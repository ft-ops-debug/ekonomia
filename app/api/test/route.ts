import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({
      error: 'Missing environment variables',
      hasUrl: !!supabaseUrl,
      hasKey: !!supabaseKey
    }, { status: 500 })
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey)

    const { data, error } = await supabase
      .from('magazines')
      .select('*')
      .limit(5)

    if (error) {
      return NextResponse.json({
        error: 'Supabase query failed',
        details: error.message
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      magazineCount: data?.length || 0,
      magazines: data
    })
  } catch (err) {
    return NextResponse.json({
      error: 'Connection failed',
      details: err instanceof Error ? err.message : 'Unknown error'
    }, { status: 500 })
  }
}
