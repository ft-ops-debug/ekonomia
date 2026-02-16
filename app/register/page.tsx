'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Mail, Lock, Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function RegisterPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const supabase = createClient()

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('Fjalekalimet nuk perputhen')
      return
    }

    if (password.length < 6) {
      setError('Fjalekalimi duhet te kete te pakten 6 karaktere')
      return
    }

    setLoading(true)

    try {
      const redirectUrl = `${window.location.origin}/auth/callback`

      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
        },
      })

      if (authError) {
        console.error('Supabase auth error:', authError.message, authError)
        if (authError.message.includes('already registered') || authError.message.includes('User already registered')) {
          setError('Ky email eshte regjistruar tashme. Provo te hysh ne llogari.')
        } else if (authError.message.includes('rate limit') || authError.message.includes('email_send_rate') || authError.message.includes('over_email_send')) {
          setError('Shume kerkesa ne nje kohe te shkurter. Provo perseri pas disa minutash.')
        } else if (authError.message.includes('valid password')) {
          setError('Fjalekalimi nuk eshte i vlefshem. Provo nje tjeter.')
        } else if (authError.message.includes('valid email') || authError.message.includes('invalid format')) {
          setError('Email-i nuk eshte i vlefshem. Kontrollo formatin.')
        } else {
          setError(`Ndodhi nje gabim: ${authError.message}`)
        }
        setLoading(false)
        return
      }

      // Supabase returns a user with empty identities when the email already exists
      if (data?.user?.identities?.length === 0) {
        setError('Ky email eshte regjistruar tashme. Provo te hysh ne llogari.')
        setLoading(false)
        return
      }

      // Registration successful - redirect to email confirmation page
      router.push('/register/confirm')
    } catch (err: any) {
      console.error('Register error:', err)
      const msg = err?.message || err?.toString() || ''
      if (msg.includes('already registered') || msg.includes('User already registered')) {
        setError('Ky email eshte regjistruar tashme. Provo te hysh ne llogari.')
      } else if (msg.includes('fetch') || msg.includes('network') || msg.includes('Failed to fetch')) {
        setError('Gabim ne lidhje me serverin. Kontrollo internetin dhe provo perseri.')
      } else {
        setError(`Ndodhi nje gabim: ${msg || 'I panjohur'}`)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gray-50 dark:bg-gray-900">
      <div className="max-w-md w-full animate-fade-in-up">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Krijo llogari
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Regjistrohu per te votuar dhe komentuar revistat
          </p>
        </div>

        <form onSubmit={handleRegister} className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-8">
          {error && (
            <div className="animate-fade-in p-4 mb-6 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl text-red-600 dark:text-red-400">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span className="text-sm">{error}</span>
              </div>
              {error.includes('regjistruar tashme') && (
                <Link href="/login" className="block mt-2 text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium ml-7">
                  Shko te faqja e hyrjes &rarr;
                </Link>
              )}
            </div>
          )}

          <div className="space-y-5">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 outline-none transition-all"
                  placeholder="email@shembull.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Fjalekalimi
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full pl-12 pr-12 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 outline-none transition-all"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Te pakten 6 karaktere</p>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Konfirmo fjalekalimin
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="w-full pl-12 pr-12 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 outline-none transition-all"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Duke regjistruar...
                </>
              ) : (
                'Regjistrohu'
              )}
            </button>
          </div>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Ke tashme llogari?{' '}
              <Link href="/login" className="text-blue-600 hover:underline font-medium">
                Hyr
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}
