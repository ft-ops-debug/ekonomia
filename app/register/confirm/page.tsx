'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Mail, AlertTriangle, ArrowRight } from 'lucide-react'

export default function ConfirmEmailPage() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-900">
      <div className={`max-w-md w-full text-center transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 p-10 relative overflow-hidden">
          {/* Top gradient bar */}
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 via-indigo-500 to-purple-500" />

          {/* Mail icon */}
          <div className={`relative transition-all duration-500 delay-200 ${mounted ? 'scale-100' : 'scale-0'}`}>
            <div className="w-24 h-24 bg-gradient-to-br from-blue-400 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-blue-500/30">
              <Mail className="w-12 h-12 text-white" />
            </div>
          </div>

          <h1 className={`text-3xl font-bold text-gray-900 dark:text-white mb-3 transition-all duration-500 delay-300 ${mounted ? 'opacity-100' : 'opacity-0'}`}>
            Konfirmo emailin tend!
          </h1>

          <p className={`text-gray-600 dark:text-gray-400 mb-6 transition-all duration-500 delay-400 ${mounted ? 'opacity-100' : 'opacity-0'}`}>
            Te kemi derguar nje email konfirmimi. Kliko linkun ne email per te aktivizuar llogarine tende.
          </p>

          {/* Spam folder warning */}
          <div className={`flex items-start gap-3 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl mb-6 text-left transition-all duration-500 delay-500 ${mounted ? 'opacity-100' : 'opacity-0'}`}>
            <AlertTriangle className="w-6 h-6 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-yellow-800 dark:text-yellow-300 text-sm">
                Kontrollo dosjen e Spam!
              </p>
              <p className="text-yellow-700 dark:text-yellow-400 text-sm mt-1">
                Emaili i konfirmimit zakonisht shkon ne dosjen <strong>Spam</strong> ose <strong>Junk</strong>. Sigurohu qe ta kontrollosh atje nese nuk e gjen ne inbox.
              </p>
            </div>
          </div>

          <div className={`space-y-3 transition-all duration-500 delay-600 ${mounted ? 'opacity-100' : 'opacity-0'}`}>
            <Link
              href="/login"
              className="flex items-center justify-center gap-2 w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 hover:-translate-y-0.5"
            >
              Shko te Hyrja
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
