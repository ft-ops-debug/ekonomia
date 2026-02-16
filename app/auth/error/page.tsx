'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { XCircle, RefreshCw, Home, Loader2 } from 'lucide-react'

function ErrorContent() {
  const searchParams = useSearchParams()
  const message = searchParams.get('message')

  const getErrorMessage = () => {
    switch (message) {
      case 'config':
        return 'Konfigurimi i sistemit nuk eshte i sakte.'
      case 'verification':
        return 'Linku i konfirmimit ka skaduar ose eshte i pavlefshem.'
      case 'exchange':
        return 'Ndodhi nje gabim gjate procesit te autentifikimit.'
      default:
        return 'Ndodhi nje gabim i papritur.'
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-8">
      <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
        <XCircle className="w-10 h-10 text-red-500" />
      </div>

      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">
        Dicka shkoi keq
      </h1>

      <p className="text-gray-600 dark:text-gray-400 mb-8">
        {getErrorMessage()}
      </p>

      <div className="space-y-3">
        <Link
          href="/register"
          className="flex items-center justify-center gap-2 w-full py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors"
        >
          <RefreshCw className="w-5 h-5" />
          Provo te regjistrohesh perseri
        </Link>

        <Link
          href="/"
          className="flex items-center justify-center gap-2 w-full py-3 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-xl font-medium transition-colors"
        >
          <Home className="w-5 h-5" />
          Kthehu ne faqen kryesore
        </Link>
      </div>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-8">
      <div className="flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    </div>
  )
}

export default function AuthErrorPage() {
  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 bg-gray-50 dark:bg-gray-900">
      <div className="max-w-md w-full text-center">
        <Suspense fallback={<LoadingState />}>
          <ErrorContent />
        </Suspense>
      </div>
    </div>
  )
}
