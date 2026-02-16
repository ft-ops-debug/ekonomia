'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { CheckCircle, Sparkles, ArrowRight } from 'lucide-react'

export default function AuthSuccessPage() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-900">
      <div className={`max-w-md w-full text-center transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 p-10 relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-400 via-blue-500 to-purple-500" />

          {/* Success icon with animation */}
          <div className={`relative transition-all duration-500 delay-200 ${mounted ? 'scale-100' : 'scale-0'}`}>
            <div className="w-24 h-24 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-green-500/30">
              <CheckCircle className="w-12 h-12 text-white" />
            </div>

            {/* Sparkles */}
            <Sparkles className={`absolute top-0 right-1/4 w-6 h-6 text-yellow-400 transition-all duration-500 delay-500 ${mounted ? 'opacity-100' : 'opacity-0'}`} />
            <Sparkles className={`absolute bottom-2 left-1/4 w-4 h-4 text-blue-400 transition-all duration-500 delay-700 ${mounted ? 'opacity-100' : 'opacity-0'}`} />
          </div>

          <h1 className={`text-3xl font-bold text-gray-900 dark:text-white mb-3 transition-all duration-500 delay-300 ${mounted ? 'opacity-100' : 'opacity-0'}`}>
            Llogaria u konfirmua!
          </h1>

          <p className={`text-gray-600 dark:text-gray-400 mb-8 transition-all duration-500 delay-400 ${mounted ? 'opacity-100' : 'opacity-0'}`}>
            Email-i yt u verifikua me sukses. Tani mund te hysh ne llogarine tende dhe te fillosh te eksplorosh revistat.
          </p>

          <div className={`space-y-3 transition-all duration-500 delay-500 ${mounted ? 'opacity-100' : 'opacity-0'}`}>
            <Link
              href="/login"
              className="flex items-center justify-center gap-2 w-full py-3.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium hover:from-blue-700 hover:to-purple-700 transition-all shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 hover:-translate-y-0.5"
            >
              Hyr ne llogari
              <ArrowRight className="w-5 h-5" />
            </Link>

            <Link
              href="/"
              className="block w-full py-3 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-xl font-medium transition-colors"
            >
              Kthehu ne faqen kryesore
            </Link>
          </div>
        </div>

        {/* Bottom text */}
        <p className={`mt-6 text-sm text-gray-500 dark:text-gray-500 transition-all duration-500 delay-700 ${mounted ? 'opacity-100' : 'opacity-0'}`}>
          Revistat e XII-6
        </p>
      </div>
    </div>
  )
}
