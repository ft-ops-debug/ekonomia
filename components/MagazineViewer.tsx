'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Loader2, AlertCircle, RefreshCw } from 'lucide-react'

interface MagazineViewerProps {
  url: string
}

export default function MagazineViewer({ url }: MagazineViewerProps) {
  const [pages, setPages] = useState<string[]>([])
  const [currentPage, setCurrentPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingProgress, setLoadingProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<'slide' | 'scroll'>('slide')
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  const loadPDF = useCallback(async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    abortControllerRef.current = new AbortController()

    setLoading(true)
    setError(null)
    setPages([])
    setLoadingProgress(0)

    try {
      const pdfjsLib = await import('pdfjs-dist')

      // Use unpkg CDN with specific version - more reliable than cdnjs for ES modules
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://unpkg.com/pdfjs-dist@5.4.530/build/pdf.worker.min.mjs'

      // Try to load PDF from browser cache first to save bandwidth
      let pdfData: ArrayBuffer
      const cache = await caches.open('pdf-cache').catch(() => null)
      const cachedResponse = cache ? await cache.match(url).catch(() => null) : null

      if (cachedResponse) {
        pdfData = await cachedResponse.arrayBuffer()
      } else {
        // Fetch PDF - try direct first, fall back to server proxy
        try {
          const directResponse = await fetch(url)
          if (!directResponse.ok) throw new Error('Direct fetch failed')
          pdfData = await directResponse.arrayBuffer()
          // Save to cache for next time
          if (cache) {
            cache.put(url, new Response(pdfData.slice(0), {
              headers: { 'Content-Type': 'application/pdf' }
            })).catch(() => {})
          }
        } catch {
          const proxyResponse = await fetch(`/api/pdf?url=${encodeURIComponent(url)}`)
          if (!proxyResponse.ok) {
            throw new Error('Nuk mund te shkarkohet revista')
          }
          pdfData = await proxyResponse.arrayBuffer()
          if (cache) {
            cache.put(url, new Response(pdfData.slice(0), {
              headers: { 'Content-Type': 'application/pdf' }
            })).catch(() => {})
          }
        }
      }

      if (abortControllerRef.current?.signal.aborted) return

      const loadingTask = pdfjsLib.getDocument({
        data: pdfData,
        cMapUrl: 'https://unpkg.com/pdfjs-dist@5.4.530/cmaps/',
        cMapPacked: true,
      })

      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Ngarkimi i PDF-se po merr shume kohe')), 60000)
      })

      const pdf = await Promise.race([loadingTask.promise, timeoutPromise])

      if (abortControllerRef.current?.signal.aborted) return

      setTotalPages(pdf.numPages)

      const pageImages: string[] = new Array(pdf.numPages).fill('')

      for (let i = 1; i <= pdf.numPages; i++) {
        if (abortControllerRef.current?.signal.aborted) return

        try {
          const page = await pdf.getPage(i)
          const scale = 2
          const viewport = page.getViewport({ scale })

          const canvas = document.createElement('canvas')
          const context = canvas.getContext('2d')
          if (!context) continue

          canvas.width = viewport.width
          canvas.height = viewport.height

          await page.render({
            canvasContext: context,
            viewport: viewport,
          } as any).promise

          pageImages[i - 1] = canvas.toDataURL('image/jpeg', 0.9)

          setPages([...pageImages])
          setLoadingProgress(Math.round((i / pdf.numPages) * 100))

          canvas.width = 0
          canvas.height = 0
        } catch (pageError) {
          console.error(`Error loading page ${i}:`, pageError)
          pageImages[i - 1] = ''
        }
      }

      setLoading(false)
    } catch (err) {
      if (abortControllerRef.current?.signal.aborted) return

      console.error('Error loading PDF:', err)
      setError(err instanceof Error ? err.message : 'Nuk mund te ngarkohet revista')
      setLoading(false)
    }
  }, [url])

  useEffect(() => {
    loadPDF()

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [loadPDF])

  const goToPage = (page: number) => {
    if (page >= 0 && page < totalPages) {
      setCurrentPage(page)
    }
  }

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (viewMode === 'slide') {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        setCurrentPage(prev => Math.min(prev + 1, totalPages - 1))
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        setCurrentPage(prev => Math.max(prev - 1, 0))
      }
    }
  }, [viewMode, totalPages])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  // Touch/swipe support
  const touchStartX = useRef(0)
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (viewMode !== 'slide') return
    const touchEndX = e.changedTouches[0].clientX
    const diff = touchStartX.current - touchEndX

    if (Math.abs(diff) > 50) {
      if (diff > 0) {
        goToPage(currentPage + 1)
      } else {
        goToPage(currentPage - 1)
      }
    }
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-8">
        <AlertCircle className="w-16 h-16 text-red-400 mb-4" />
        <p className="text-red-500 text-lg mb-2 text-center">{error}</p>
        <p className="text-gray-500 dark:text-gray-400 text-sm mb-6 text-center">
          Sigurohu qe ke nje lidhje te mire interneti
        </p>
        <button
          onClick={loadPDF}
          className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-full font-medium hover:bg-blue-700 transition-colors"
        >
          <RefreshCw className="w-5 h-5" />
          Provo perseri
        </button>
      </div>
    )
  }

  if (loading && pages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-8">
        <Loader2 className="w-12 h-12 animate-spin text-blue-500 mb-4" />
        <p className="text-gray-600 dark:text-gray-400 mb-4">Duke ngarkuar revisten...</p>
        {loadingProgress > 0 && (
          <div className="w-48">
            <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300"
                style={{ width: `${loadingProgress}%` }}
              />
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center mt-2">
              {loadingProgress}%
            </p>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="relative">
      {/* View mode toggle - minimal, floating */}
      <div className="absolute top-4 right-4 z-20 flex gap-1 p-1 bg-black/40 backdrop-blur-sm rounded-full">
        <button
          onClick={() => setViewMode('slide')}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
            viewMode === 'slide'
              ? 'bg-white text-gray-900'
              : 'text-white/80 hover:text-white'
          }`}
        >
          Rrëshqit
        </button>
        <button
          onClick={() => setViewMode('scroll')}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
            viewMode === 'scroll'
              ? 'bg-white text-gray-900'
              : 'text-white/80 hover:text-white'
          }`}
        >
          Lëviz
        </button>
      </div>

      {viewMode === 'slide' ? (
        <div
          className="relative"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Main page display - clean, full focus on magazine */}
          <div className="relative flex items-center justify-center bg-gradient-to-b from-gray-900 to-gray-800 min-h-[80vh] py-8">
            {pages[currentPage] ? (
              <img
                src={pages[currentPage]}
                alt={`Faqja ${currentPage + 1}`}
                className="max-h-[75vh] w-auto object-contain shadow-2xl rounded-lg"
                style={{
                  boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.1)'
                }}
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-gray-400">
                <Loader2 className="w-8 h-8 animate-spin mb-2" />
                <span>Duke ngarkuar faqjen...</span>
              </div>
            )}

            {/* Navigation arrows - sleek design */}
            <button
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage === 0}
              className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 p-3 md:p-4 bg-white/10 backdrop-blur-sm rounded-full hover:bg-white/20 disabled:opacity-20 disabled:cursor-not-allowed transition-all hover:scale-110 group"
            >
              <ChevronLeft className="w-6 h-6 md:w-8 md:h-8 text-white group-hover:text-white" />
            </button>
            <button
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage === totalPages - 1}
              className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 p-3 md:p-4 bg-white/10 backdrop-blur-sm rounded-full hover:bg-white/20 disabled:opacity-20 disabled:cursor-not-allowed transition-all hover:scale-110 group"
            >
              <ChevronRight className="w-6 h-6 md:w-8 md:h-8 text-white group-hover:text-white" />
            </button>

            {/* Page counter - minimal */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 bg-black/40 backdrop-blur-sm rounded-full text-white text-sm font-medium">
              {currentPage + 1} / {totalPages}
              {loading && pages.length > 0 && (
                <span className="ml-2 text-blue-300">
                  ({loadingProgress}%)
                </span>
              )}
            </div>
          </div>

          {/* Page dots - minimal */}
          <div className="flex justify-center gap-1.5 py-4 bg-gray-900 overflow-x-auto px-4">
            {Array.from({ length: totalPages }).map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentPage(index)}
                className={`h-2 rounded-full transition-all flex-shrink-0 ${
                  index === currentPage
                    ? 'bg-blue-500 w-8'
                    : pages[index]
                      ? 'bg-gray-600 hover:bg-gray-500 w-2'
                      : 'bg-gray-700 w-2'
                }`}
              />
            ))}
          </div>
        </div>
      ) : (
        /* Scroll mode - clean vertical scroll */
        <div
          ref={scrollContainerRef}
          className="max-h-[85vh] overflow-y-auto bg-gradient-to-b from-gray-900 to-gray-800 scroll-smooth"
        >
          <div className="flex flex-col items-center gap-8 py-8 px-4">
            {Array.from({ length: totalPages }).map((_, index) => (
              <div key={index} className="relative">
                {pages[index] ? (
                  <img
                    src={pages[index]}
                    alt={`Faqja ${index + 1}`}
                    className="max-w-full md:max-w-3xl shadow-2xl rounded-lg"
                    style={{
                      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                    }}
                  />
                ) : (
                  <div className="w-full md:w-[700px] h-[900px] bg-gray-700 rounded-lg flex items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
                  </div>
                )}
                {/* Page number - subtle */}
                <div className="absolute bottom-4 right-4 px-3 py-1.5 bg-black/50 backdrop-blur-sm rounded-full text-white text-xs font-medium">
                  {index + 1}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
