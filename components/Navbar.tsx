'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Settings, LogOut, User, Menu, X, Sun, Moon, Eye, EyeOff } from 'lucide-react'

export default function Navbar() {
  const [user, setUser] = useState<any>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(false)
  const [showRealName, setShowRealName] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    // Check theme
    const savedTheme = localStorage.getItem('theme')
    if (savedTheme === 'dark') {
      setDarkMode(true)
      document.documentElement.classList.add('dark')
    }

    // Get user and check admin with timeout
    const init = async () => {
      // Set a timeout to prevent infinite loading
      const timeout = setTimeout(() => {
        setLoading(false)
      }, 5000)

      try {
        // Get session from Supabase
        const { data: { session } } = await supabase.auth.getSession()

        if (!session) {
          clearTimeout(timeout)
          setLoading(false)
          return
        }

        // Use API route to verify user and check admin
        const response = await fetch('/api/auth/check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken: session.access_token })
        })

        const data = await response.json()

        if (data.user) {
          setUser(data.user)
          setIsAdmin(data.isAdmin)

          // Fetch profile settings
          const profileRes = await fetch(`/api/profile?userId=${data.user.id}`)
          const profileData = await profileRes.json()
          if (profileData.profile) {
            setShowRealName(profileData.profile.show_real_name)
          }
        }
      } catch (e) {
        console.error('Error:', e)
      } finally {
        clearTimeout(timeout)
        setLoading(false)
      }
    }

    init()

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user && session.access_token) {
        try {
          const response = await fetch('/api/auth/check', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accessToken: session.access_token })
          })

          const data = await response.json()

          if (data.user) {
            setUser(data.user)
            setIsAdmin(data.isAdmin)

            // Fetch profile settings
            const profileRes = await fetch(`/api/profile?userId=${data.user.id}`)
            const profileData = await profileRes.json()
            if (profileData.profile) {
              setShowRealName(profileData.profile.show_real_name)
            }
          } else {
            setUser(null)
            setIsAdmin(false)
          }
        } catch (e) {
          console.error('Auth change error:', e)
          setUser(session.user)
          setIsAdmin(false)
        }
      } else {
        setUser(null)
        setIsAdmin(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const toggleTheme = () => {
    const newDarkMode = !darkMode
    setDarkMode(newDarkMode)
    if (newDarkMode) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('theme', 'light')
    }
  }

  const toggleNameVisibility = async () => {
    if (!user || savingProfile) return

    setSavingProfile(true)
    const newValue = !showRealName

    try {
      // Get current session for access token
      const { data: { session } } = await supabase.auth.getSession()

      const response = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          displayName: user.email?.split('@')[0] || null,
          showRealName: newValue,
          accessToken: session?.access_token,
        })
      })

      if (response.ok) {
        setShowRealName(newValue)
        // Notify other components about profile change
        window.dispatchEvent(new CustomEvent('profileUpdated', { detail: { showRealName: newValue } }))
      } else {
        const data = await response.json()
        console.error('Profile save failed:', data)
      }
    } catch (e) {
      console.error('Error saving profile:', e)
    } finally {
      setSavingProfile(false)
    }
  }

  const handleLogout = () => {
    // Clear all storage
    try {
      localStorage.clear()
      sessionStorage.clear()
    } catch (e) {
      // Ignore storage errors
    }

    // Clear all cookies
    document.cookie.split(";").forEach((c) => {
      const name = c.split("=")[0].trim()
      document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/"
    })

    // Force full page reload
    window.location.replace('/')
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="font-bold text-lg text-gray-900 dark:text-white">
            <span className="text-primary-600">Revistat</span>
            <span className="text-gray-500 dark:text-gray-400 font-normal"> e XII-6</span>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden sm:flex items-center gap-3">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
              title={darkMode ? 'Modaliteti i drites' : 'Modaliteti i erret'}
            >
              {darkMode ? <Sun className="w-5 h-5 text-yellow-500" /> : <Moon className="w-5 h-5 text-gray-600" />}
            </button>

            {loading ? (
              <div className="w-20 h-9 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse" />
            ) : user ? (
              <>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary-600 text-white text-sm font-medium hover:bg-primary-700"
                  >
                    <Settings className="w-4 h-4" />
                    Admin
                  </Link>
                )}

                {/* Name visibility toggle */}
                <button
                  onClick={toggleNameVisibility}
                  disabled={savingProfile}
                  className={`flex items-center gap-2 px-3 py-2 rounded-full text-sm transition-colors ${
                    showRealName
                      ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                  } hover:opacity-80 disabled:opacity-50`}
                  title={showRealName ? 'Komentet tregojne emrin tend' : 'Komentet jane anonime'}
                >
                  {showRealName ? (
                    <>
                      <Eye className="w-4 h-4" />
                      <span className="hidden md:inline">Emri dukshëm</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-4 h-4" />
                      <span className="hidden md:inline">Anonim</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-800">
                  <User className="w-4 h-4 text-primary-600" />
                  <span className="text-sm text-gray-700 dark:text-gray-300 max-w-[100px] truncate">
                    {user.email?.split('@')[0]}
                  </span>
                </div>

                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  <LogOut className="w-4 h-4" />
                  Dil
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-4 py-2 text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                >
                  Hyr
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 text-sm bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-full hover:bg-gray-800 dark:hover:bg-gray-100"
                >
                  Regjistrohu
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center gap-2 sm:hidden">
            <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
              {darkMode ? <Sun className="w-5 h-5 text-yellow-500" /> : <Moon className="w-5 h-5 text-gray-600" />}
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
          <div className="px-4 py-4 space-y-2">
            {loading ? (
              <div className="py-4 text-center">
                <div className="w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto" />
              </div>
            ) : user ? (
              <>
                <div className="flex items-center gap-3 px-3 py-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <User className="w-5 h-5 text-primary-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{user.email?.split('@')[0]}</p>
                    <p className="text-xs text-gray-500">{user.email}</p>
                  </div>
                </div>

                {/* Mobile name visibility toggle */}
                <button
                  onClick={toggleNameVisibility}
                  disabled={savingProfile}
                  className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-colors ${
                    showRealName
                      ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                  } disabled:opacity-50`}
                >
                  {showRealName ? (
                    <>
                      <Eye className="w-5 h-5" />
                      Emri dukshëm në komente
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-5 h-5" />
                      Anonim në komente
                    </>
                  )}
                </button>

                {isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 w-full px-4 py-3 rounded-xl bg-primary-600 text-white font-medium"
                  >
                    <Settings className="w-5 h-5" />
                    Paneli i Adminit
                  </Link>
                )}

                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  <LogOut className="w-5 h-5" />
                  Dil nga llogaria
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full px-4 py-3 text-center rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  Hyr
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full px-4 py-3 text-center rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900"
                >
                  Regjistrohu
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}
