'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Upload,
  Trash2,
  Loader2,
  FileText,
  AlertCircle,
  CheckCircle,
  Shield,
  LogOut,
  ImageIcon,
  Pencil,
  X,
  Save
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { Magazine } from '@/lib/types'

export default function AdminPage() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const thumbnailInputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [magazines, setMagazines] = useState<Magazine[]>([])
  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Form state
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [thumbnail, setThumbnail] = useState<File | null>(null)
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null)
  const [generatingThumbnail, setGeneratingThumbnail] = useState(false)

  // Edit state
  const [editingMagazine, setEditingMagazine] = useState<Magazine | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editAuthor, setEditAuthor] = useState('')
  const [editThumbnail, setEditThumbnail] = useState<File | null>(null)
  const [editThumbnailPreview, setEditThumbnailPreview] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        router.push('/login')
        return
      }

      const { data: adminData } = await supabase
        .from('admins')
        .select('user_id')
        .eq('user_id', user.id)
        .single()

      if (!adminData) {
        router.push('/')
        return
      }

      setIsAdmin(true)

      const { data: magazinesData } = await supabase
        .from('magazines')
        .select('*')
        .order('created_at', { ascending: false })

      setMagazines(magazinesData || [])
      setLoading(false)
    }

    checkAdmin()
  }, [router, supabase])

  // Generate thumbnail from PDF using dynamic import
  const generateThumbnailFromPDF = async (pdfFile: File): Promise<Blob | null> => {
    try {
      setGeneratingThumbnail(true)

      // Dynamically import pdfjs-dist only when needed
      const pdfjsLib = await import('pdfjs-dist')

      // Use unpkg CDN with specific version - more reliable than cdnjs for ES modules
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://unpkg.com/pdfjs-dist@5.4.530/build/pdf.worker.min.mjs'

      const arrayBuffer = await pdfFile.arrayBuffer()
      const pdf = await pdfjsLib.getDocument({
        data: arrayBuffer,
        cMapUrl: 'https://unpkg.com/pdfjs-dist@5.4.530/cmaps/',
        cMapPacked: true,
      }).promise
      const page = await pdf.getPage(1)

      // Use higher scale for better quality thumbnail
      const scale = 2
      const viewport = page.getViewport({ scale })

      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d')
      if (!context) return null

      canvas.width = viewport.width
      canvas.height = viewport.height

      await page.render({
        canvasContext: context,
        viewport: viewport,
      } as any).promise

      return new Promise((resolve) => {
        canvas.toBlob((blob) => {
          // Clean up canvas
          canvas.width = 0
          canvas.height = 0
          resolve(blob)
        }, 'image/jpeg', 0.9)
      })
    } catch (err) {
      console.error('Error generating thumbnail:', err)
      setError('Nuk mund te gjenerohej kopertina automatikisht. Mund ta ngarkosh manualisht.')
      return null
    } finally {
      setGeneratingThumbnail(false)
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile)
      setError('')

      // Auto-generate thumbnail from PDF
      const thumbnailBlob = await generateThumbnailFromPDF(selectedFile)
      if (thumbnailBlob) {
        const thumbnailFile = new File([thumbnailBlob], 'thumbnail.jpg', { type: 'image/jpeg' })
        setThumbnail(thumbnailFile)
        setThumbnailPreview(URL.createObjectURL(thumbnailBlob))
      }
    } else {
      setError('Ju lutem zgjidhni nje skedar PDF')
      setFile(null)
    }
  }

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile && selectedFile.type.startsWith('image/')) {
      setThumbnail(selectedFile)
      setThumbnailPreview(URL.createObjectURL(selectedFile))
      setError('')
    } else {
      setError('Ju lutem zgjidhni nje imazh (PNG, JPG)')
      setThumbnail(null)
      setThumbnailPreview(null)
    }
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!file || !title.trim() || !author.trim()) {
      setError('Ju lutem plotesoni te gjitha fushat')
      return
    }

    setUploading(true)

    try {
      // Upload PDF
      const pdfFileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
      const { error: uploadError } = await supabase.storage
        .from('magazines')
        .upload(pdfFileName, file)

      if (uploadError) throw uploadError

      const { data: { publicUrl: pdfUrl } } = supabase.storage
        .from('magazines')
        .getPublicUrl(pdfFileName)

      // Upload thumbnail if available
      let thumbnailUrl = null
      if (thumbnail) {
        const thumbFileName = `thumb-${Date.now()}.jpg`
        const { error: thumbError } = await supabase.storage
          .from('magazines')
          .upload(thumbFileName, thumbnail)

        if (!thumbError) {
          const { data: { publicUrl } } = supabase.storage
            .from('magazines')
            .getPublicUrl(thumbFileName)
          thumbnailUrl = publicUrl
        }
      }

      // Insert magazine record
      const { data: magazineData, error: insertError } = await supabase
        .from('magazines')
        .insert({
          title: title.trim(),
          author: author.trim(),
          pdf_url: pdfUrl,
          thumbnail_url: thumbnailUrl,
        })
        .select()
        .single()

      if (insertError) throw insertError

      setMagazines((prev) => [magazineData, ...prev])
      setSuccess('Revista u ngarkua me sukses!')
      setTitle('')
      setAuthor('')
      setFile(null)
      setThumbnail(null)
      setThumbnailPreview(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      if (thumbnailInputRef.current) thumbnailInputRef.current.value = ''
    } catch (err) {
      console.error('Upload error:', err)
      setError('Ndodhi nje gabim gjate ngarkimit. Provo perseri.')
    }

    setUploading(false)
  }

  const handleDelete = async (magazine: Magazine) => {
    if (!confirm(`Je i sigurt qe deshiron te fshish "${magazine.title}"?`)) {
      return
    }

    setDeleting(magazine.id)

    try {
      const pdfFileName = magazine.pdf_url.split('/').pop()
      if (pdfFileName) {
        await supabase.storage.from('magazines').remove([pdfFileName])
      }

      if (magazine.thumbnail_url) {
        const thumbFileName = magazine.thumbnail_url.split('/').pop()
        if (thumbFileName) {
          await supabase.storage.from('magazines').remove([thumbFileName])
        }
      }

      const { error } = await supabase
        .from('magazines')
        .delete()
        .eq('id', magazine.id)

      if (error) throw error

      setMagazines((prev) => prev.filter((m) => m.id !== magazine.id))
      setSuccess('Revista u fshi me sukses!')
    } catch (err) {
      console.error('Delete error:', err)
      setError('Ndodhi nje gabim gjate fshirjes.')
    }

    setDeleting(null)
  }

  const startEditing = (magazine: Magazine) => {
    setEditingMagazine(magazine)
    setEditTitle(magazine.title)
    setEditAuthor(magazine.author)
    setEditThumbnailPreview(magazine.thumbnail_url || null)
    setEditThumbnail(null)
  }

  const cancelEditing = () => {
    setEditingMagazine(null)
    setEditTitle('')
    setEditAuthor('')
    setEditThumbnail(null)
    setEditThumbnailPreview(null)
  }

  const handleEditThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile && selectedFile.type.startsWith('image/')) {
      setEditThumbnail(selectedFile)
      setEditThumbnailPreview(URL.createObjectURL(selectedFile))
    }
  }

  const handleSaveEdit = async () => {
    if (!editingMagazine || !editTitle.trim() || !editAuthor.trim()) {
      setError('Ju lutem plotesoni te gjitha fushat')
      return
    }

    setSaving(true)
    setError('')

    try {
      let newThumbnailUrl = editingMagazine.thumbnail_url

      if (editThumbnail) {
        if (editingMagazine.thumbnail_url) {
          const oldThumbName = editingMagazine.thumbnail_url.split('/').pop()
          if (oldThumbName) {
            await supabase.storage.from('magazines').remove([oldThumbName])
          }
        }

        const thumbFileName = `thumb-${Date.now()}.jpg`
        const { error: thumbError } = await supabase.storage
          .from('magazines')
          .upload(thumbFileName, editThumbnail)

        if (!thumbError) {
          const { data: { publicUrl } } = supabase.storage
            .from('magazines')
            .getPublicUrl(thumbFileName)
          newThumbnailUrl = publicUrl
        }
      }

      const { error: updateError } = await supabase
        .from('magazines')
        .update({
          title: editTitle.trim(),
          author: editAuthor.trim(),
          thumbnail_url: newThumbnailUrl,
        })
        .eq('id', editingMagazine.id)

      if (updateError) throw updateError

      setMagazines((prev) =>
        prev.map((m) =>
          m.id === editingMagazine.id
            ? { ...m, title: editTitle.trim(), author: editAuthor.trim(), thumbnail_url: newThumbnailUrl }
            : m
        )
      )

      setSuccess('Revista u perditesua me sukses!')
      cancelEditing()
    } catch (err) {
      console.error('Update error:', err)
      setError('Ndodhi nje gabim gjate perditesimit.')
    }

    setSaving(false)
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
      </div>
    )
  }

  if (!isAdmin) return null

  return (
    <div className="min-h-screen py-8 bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8 text-primary-600" />
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Paneli i Adminit</h1>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span className="hidden sm:inline">Dil</span>
          </button>
        </motion.div>

        {/* Messages */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 p-4 mb-6 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl text-red-600 dark:text-red-400"
            >
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 p-4 mb-6 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-xl text-green-600 dark:text-green-400"
            >
              <CheckCircle className="w-5 h-5 flex-shrink-0" />
              <span>{success}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Upload Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 mb-8"
        >
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
            <Upload className="w-5 h-5" />
            Ngarko Reviste te Re
          </h2>

          <form onSubmit={handleUpload} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Titulli
                </label>
                <input
                  id="title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:border-primary-500 focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-800 outline-none transition-all"
                  placeholder="Emri i revistes"
                />
              </div>

              <div>
                <label htmlFor="author" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Autori
                </label>
                <input
                  id="author"
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:border-primary-500 focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-800 outline-none transition-all"
                  placeholder="Emri i autorit"
                />
              </div>
            </div>

            <div>
              <label htmlFor="file" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Skedari PDF
              </label>
              <input
                ref={fileInputRef}
                id="file"
                type="file"
                accept=".pdf"
                onChange={handleFileChange}
                required
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:border-primary-500 outline-none transition-all file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-primary-100 dark:file:bg-primary-900 file:text-primary-600 dark:file:text-primary-400 file:font-medium"
              />
              {file && (
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                  Zgjedhur: {file.name}
                </p>
              )}
            </div>

            {generatingThumbnail && (
              <div className="flex items-center gap-2 text-sm text-primary-600 dark:text-primary-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                Duke gjeneruar kopertinen nga PDF...
              </div>
            )}

            {thumbnailPreview && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  <span className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4" />
                    Kopertina (e gjeneruar automatikisht)
                  </span>
                </label>
                <div className="flex items-start gap-4">
                  <div className="relative w-32 aspect-[3/4] rounded-lg overflow-hidden border border-gray-200 dark:border-gray-600">
                    <Image
                      src={thumbnailPreview}
                      alt="Preview"
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                      Mund te ngarkosh nje imazh tjeter nese deshiron:
                    </p>
                    <input
                      ref={thumbnailInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleThumbnailChange}
                      className="w-full text-sm px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>
            )}

            <motion.button
              type="submit"
              disabled={uploading || generatingThumbnail}
              whileTap={{ scale: 0.98 }}
              className="w-full sm:w-auto px-8 py-3 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Duke ngarkuar...
                </>
              ) : (
                <>
                  <Upload className="w-5 h-5" />
                  Ngarko
                </>
              )}
            </motion.button>
          </form>
        </motion.div>

        {/* Edit Modal */}
        <AnimatePresence>
          {editingMagazine && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
              onClick={cancelEditing}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden"
              >
                <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                    <Pencil className="w-5 h-5" />
                    Ndrysho Revisten
                  </h3>
                  <button
                    onClick={cancelEditing}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                  </button>
                </div>

                <div className="p-6 space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Titulli
                    </label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:border-primary-500 focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-800 outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Autori
                    </label>
                    <input
                      type="text"
                      value={editAuthor}
                      onChange={(e) => setEditAuthor(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:border-primary-500 focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-800 outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Kopertina
                    </label>
                    <div className="flex items-start gap-4">
                      {editThumbnailPreview && (
                        <div className="relative w-24 aspect-[3/4] rounded-lg overflow-hidden border border-gray-200 dark:border-gray-600">
                          <Image
                            src={editThumbnailPreview}
                            alt="Current thumbnail"
                            fill
                            className="object-cover"
                          />
                        </div>
                      )}
                      <div className="flex-1">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleEditThumbnailChange}
                          className="w-full text-sm px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        />
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Zgjidh nje imazh te ri per te ndryshuar kopertinen
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                  <button
                    onClick={cancelEditing}
                    className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                  >
                    Anulo
                  </button>
                  <button
                    onClick={handleSaveEdit}
                    disabled={saving}
                    className="flex items-center gap-2 px-6 py-2 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Duke ruajtur...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        Ruaj
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Magazines List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden"
        >
          <div className="p-6 border-b border-gray-100 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Revistat ({magazines.length})
            </h2>
          </div>

          {magazines.length === 0 ? (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
              Nuk ka revista ende. Ngarko revisten e pare!
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              {magazines.map((magazine) => (
                <div
                  key={magazine.id}
                  className="p-4 flex items-center gap-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                >
                  <div className="w-12 h-16 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700 flex-shrink-0">
                    {magazine.thumbnail_url ? (
                      <Image
                        src={magazine.thumbnail_url}
                        alt={magazine.title}
                        width={48}
                        height={64}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <FileText className="w-5 h-5 text-gray-400" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 dark:text-white truncate">{magazine.title}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">nga {magazine.author}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => startEditing(magazine)}
                      className="p-2 text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors"
                      aria-label="Ndrysho"
                    >
                      <Pencil className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(magazine)}
                      disabled={deleting === magazine.id}
                      className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50"
                      aria-label="Fshi"
                    >
                      {deleting === magazine.id ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Trash2 className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
