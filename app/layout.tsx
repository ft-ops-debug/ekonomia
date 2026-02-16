import type { Metadata } from 'next'
import './globals.css'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import ThemeProvider from '@/components/ThemeProvider'

export const metadata: Metadata = {
  title: 'Revistat e XII-6',
  description: 'Koleksioni i revistave te klases XII-6',
}

// Build version - changes with each deploy
const BUILD_VERSION = Date.now().toString()

// Script that runs before React to handle theme and version check
const initScript = `
  (function() {
    // Apply theme immediately
    try {
      var theme = localStorage.getItem('theme');
      var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (theme === 'dark' || (!theme && prefersDark)) {
        document.documentElement.classList.add('dark');
      }
    } catch(e) {}

    // Version check - refresh once if build changed
    try {
      var BUILD = '${BUILD_VERSION}';
      var lastBuild = sessionStorage.getItem('build_v');
      if (lastBuild && lastBuild !== BUILD) {
        sessionStorage.setItem('build_v', BUILD);
        location.reload();
        return;
      }
      sessionStorage.setItem('build_v', BUILD);
    } catch(e) {}
  })();
`

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="sq" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initScript }} />
      </head>
      <body className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900 transition-colors">
        <ThemeProvider>
          <Navbar />
          <main className="flex-1 pt-16">
            {children}
          </main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  )
}
