'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Maximize2, Minimize2, AlertCircle, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react'

interface PDFViewerProps {
  url: string
}

export default function PDFViewer({ url }: PDFViewerProps) {
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [hasError, setHasError] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [retryCount, setRetryCount] = useState(0)

  // PDF.js viewer URL (Mozilla's viewer) - prevents download and works reliably
  const pdfJsUrl = `https://mozilla.github.io/pdf.js/web/viewer.html?file=${encodeURIComponent(url)}#pagemode=none&zoom=page-fit`

  useEffect(() => {
    setIsLoading(true)
    setHasError(false)

    // Check if PDF is accessible
    const checkPdf = async () => {
      try {
        const response = await fetch(url, { method: 'HEAD' })
        if (!response.ok) {
          setHasError(true)
        }
        setIsLoading(false)
      } catch {
        setHasError(true)
        setIsLoading(false)
      }
    }

    const timer = setTimeout(checkPdf, 500)
    return () => clearTimeout(timer)
  }, [url, retryCount])

  const handleRetry = () => {
    setRetryCount(prev => prev + 1)
  }

  const handleIframeLoad = () => {
    setIsLoading(false)
  }

  const handleIframeError = () => {
    setHasError(true)
    setIsLoading(false)
  }

  return (
    <div className="flex flex-col items-center w-full">
      {/* Controls */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-2 sm:gap-4 mb-4 sm:mb-6 bg-white/90 backdrop-blur-sm rounded-full px-4 sm:px-6 py-2 sm:py-3 shadow-lg border border-gray-200"
      >
        <button
          onClick={() => setIsFullscreen(!isFullscreen)}
          className="flex items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 rounded-full hover:bg-gray-100 active:scale-95 transition-all text-xs sm:text-sm font-medium text-gray-700"
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="w-4 h-4" />
              <span className="hidden sm:inline">Zvogelo</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-4 h-4" />
              <span className="hidden sm:inline">Zmadhoje</span>
            </>
          )}
        </button>

        {hasError && (
          <>
            <div className="w-px h-6 bg-gray-200" />
            <button
              onClick={handleRetry}
              className="flex items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 rounded-full hover:bg-gray-100 active:scale-95 transition-all text-xs sm:text-sm font-medium text-gray-700"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="hidden sm:inline">Provo perseri</span>
            </button>
          </>
        )}
      </motion.div>

      {/* PDF Embed */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`w-full bg-gray-900 rounded-2xl overflow-hidden shadow-2xl transition-all duration-300 ${
          isFullscreen ? 'fixed inset-2 sm:inset-4 z-50' : 'max-w-5xl'
        }`}
        style={{ height: isFullscreen ? 'calc(100vh - 1rem)' : '85vh', minHeight: '400px' }}
      >
        {isFullscreen && (
          <button
            onClick={() => setIsFullscreen(false)}
            className="absolute top-2 right-2 sm:top-4 sm:right-4 z-10 bg-white/90 backdrop-blur-sm rounded-full p-2 shadow-lg hover:bg-white active:scale-95 transition-all"
          >
            <Minimize2 className="w-5 h-5" />
          </button>
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900 z-10">
            <div className="flex flex-col items-center gap-4">
              <div className="w-12 h-12 border-4 border-white/20 border-t-white rounded-full animate-spin" />
              <p className="text-white/70 text-sm">Duke ngarkuar PDF...</p>
            </div>
          </div>
        )}

        {/* Error state */}
        {hasError && !isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900 z-10">
            <div className="flex flex-col items-center gap-4 text-center p-6">
              <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center">
                <AlertCircle className="w-8 h-8 text-red-400" />
              </div>
              <p className="text-white/90 font-medium">PDF nuk mund te ngarkohet</p>
              <p className="text-white/50 text-sm max-w-xs">
                Kjo mund te ndodhe per shkak te lidhjes. Provo perseri.
              </p>
              <button
                onClick={handleRetry}
                className="mt-2 flex items-center gap-2 px-6 py-3 bg-white text-gray-900 rounded-full font-medium hover:bg-gray-100 active:scale-95 transition-all"
              >
                <RefreshCw className="w-4 h-4" />
                Provo perseri
              </button>
              <a
                href={pdfJsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white/50 text-sm hover:text-white/70 underline mt-2"
              >
                Hap ne dritare te re
              </a>
            </div>
          </div>
        ) : (
          <iframe
            key={retryCount}
            src={pdfJsUrl}
            className="w-full h-full border-0"
            title="PDF Viewer"
            onLoad={handleIframeLoad}
            onError={handleIframeError}
            style={{ colorScheme: 'dark' }}
          />
        )}
      </motion.div>

      {/* Fullscreen overlay */}
      {isFullscreen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40"
          onClick={() => setIsFullscreen(false)}
        />
      )}
    </div>
  )
}
