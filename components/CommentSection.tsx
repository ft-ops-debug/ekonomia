'use client'

import { useState, useEffect } from 'react'
import { MessageCircle, Send, User, AlertCircle, RefreshCw, Shield, Trash2, Loader2, Pencil, X, Check } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { Comment, Profile } from '@/lib/types'

interface CommentSectionProps {
  magazineId: string
}

interface CommentWithProfile extends Comment {
  profile?: Profile | null
}

export default function CommentSection({ magazineId }: CommentSectionProps) {
  const [comments, setComments] = useState<CommentWithProfile[]>([])
  const [newComment, setNewComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [user, setUser] = useState<{ id: string; email: string } | null>(null)
  const [userProfile, setUserProfile] = useState<Profile | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [deletingComment, setDeletingComment] = useState<string | null>(null)
  const [hasCommented, setHasCommented] = useState(false)
  const [editingComment, setEditingComment] = useState<string | null>(null)
  const [editContent, setEditContent] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const supabase = createClient()

  const fetchProfiles = async (userIds: string[]): Promise<Record<string, Profile>> => {
    if (userIds.length === 0) return {}

    try {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .in('user_id', userIds)

      const profileMap: Record<string, Profile> = {}
      if (data) {
        data.forEach((profile: Profile) => {
          profileMap[profile.user_id] = profile
        })
      }
      return profileMap
    } catch (e) {
      console.error('Error fetching profiles:', e)
      return {}
    }
  }

  const fetchData = async () => {
    setLoading(true)
    setError(null)

    const timeout = setTimeout(() => {
      setLoading(false)
    }, 5000)

    try {
      const { data: { session } } = await supabase.auth.getSession()

      if (session?.user) {
        setUser({ id: session.user.id, email: session.user.email || '' })

        // Check if user is admin
        const response = await fetch('/api/auth/check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken: session.access_token })
        })
        const authData = await response.json()
        setIsAdmin(authData.isAdmin || false)

        // Fetch current user's profile
        const profileRes = await fetch(`/api/profile?userId=${session.user.id}`)
        const profileData = await profileRes.json()
        if (profileData.profile) {
          setUserProfile(profileData.profile)
        }
      }

      const { data: commentsData, error: fetchError } = await supabase
        .from('comments')
        .select('*')
        .eq('magazine_id', magazineId)
        .order('created_at', { ascending: false })

      if (fetchError) {
        throw new Error('Nuk mund te ngarkohen komentet')
      }

      const commentsArray = (commentsData || []) as Comment[]

      // Check if current user has already commented
      if (session?.user) {
        const userAlreadyCommented = commentsArray.some(c => c.user_id === session.user.id)
        setHasCommented(userAlreadyCommented)
      }

      // Fetch profiles for all comment authors
      const userIds = Array.from(new Set(commentsArray.map(c => c.user_id)))
      const profiles = await fetchProfiles(userIds)

      // Attach profiles to comments
      const commentsWithProfiles: CommentWithProfile[] = commentsArray.map(comment => ({
        ...comment,
        profile: profiles[comment.user_id] || null
      }))

      setComments(commentsWithProfiles)
    } catch (err) {
      console.error('Error fetching comments:', err)
      setError(err instanceof Error ? err.message : 'Ndodhi nje gabim')
    } finally {
      clearTimeout(timeout)
      setLoading(false)
    }
  }

  // Refetch user profile when it's updated in Navbar
  const refetchUserProfile = async () => {
    if (!user) return
    try {
      const profileRes = await fetch(`/api/profile?userId=${user.id}`)
      const profileData = await profileRes.json()
      if (profileData.profile) {
        setUserProfile(profileData.profile)
      }
    } catch (e) {
      console.error('Error refetching profile:', e)
    }
  }

  useEffect(() => {
    fetchData()
  }, [magazineId])

  useEffect(() => {
    // Listen for profile updates from Navbar
    const handleProfileUpdate = () => {
      refetchUserProfile()
    }

    window.addEventListener('profileUpdated', handleProfileUpdate)
    return () => {
      window.removeEventListener('profileUpdated', handleProfileUpdate)
    }
  }, [user])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)

    if (!user) {
      window.location.href = '/login'
      return
    }

    if (!newComment.trim()) return

    setSubmitting(true)

    try {
      const { data, error: insertError } = await supabase
        .from('comments')
        .insert({
          magazine_id: magazineId,
          user_id: user.id,
          content: newComment.trim()
        })
        .select()
        .single()

      if (insertError) {
        throw new Error('Nuk mund te dergohet komenti')
      }

      if (data) {
        const newCommentWithProfile: CommentWithProfile = {
          ...(data as Comment),
          profile: userProfile
        }
        setComments((prev) => [newCommentWithProfile, ...prev])
        setNewComment('')
        setHasCommented(true)
      }
    } catch (err) {
      console.error('Error submitting comment:', err)
      setSubmitError(err instanceof Error ? err.message : 'Ndodhi nje gabim')
      setTimeout(() => setSubmitError(null), 3000)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteComment = async (commentId: string, isOwnComment: boolean) => {
    if (deletingComment) return
    if (!isAdmin && !isOwnComment) return

    if (!confirm('Je i sigurt qe deshiron te fshish kete koment?')) return

    setDeletingComment(commentId)

    try {
      const { error: deleteError } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId)

      if (deleteError) {
        throw new Error('Nuk mund te fshihet komenti')
      }

      // If user deleted their own comment, allow them to comment again
      const deletedComment = comments.find(c => c.id === commentId)
      if (deletedComment && user && deletedComment.user_id === user.id) {
        setHasCommented(false)
      }

      setComments((prev) => prev.filter((c) => c.id !== commentId))
    } catch (err) {
      console.error('Error deleting comment:', err)
      alert('Ndodhi nje gabim gjate fshirjes se komentit')
    } finally {
      setDeletingComment(null)
    }
  }

  const startEditing = (comment: CommentWithProfile) => {
    setEditingComment(comment.id)
    setEditContent(comment.content)
  }

  const cancelEditing = () => {
    setEditingComment(null)
    setEditContent('')
  }

  const handleSaveEdit = async (commentId: string) => {
    if (!editContent.trim() || savingEdit) return

    setSavingEdit(true)

    try {
      const { error: updateError } = await supabase
        .from('comments')
        .update({ content: editContent.trim() })
        .eq('id', commentId)

      if (updateError) {
        throw new Error('Nuk mund te ruhet komenti')
      }

      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId ? { ...c, content: editContent.trim() } : c
        )
      )
      setEditingComment(null)
      setEditContent('')
    } catch (err) {
      console.error('Error saving comment:', err)
      alert('Ndodhi nje gabim gjate ruajtjes se komentit')
    } finally {
      setSavingEdit(false)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('sq-AL', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getDisplayName = (comment: CommentWithProfile) => {
    const realName = comment.profile?.display_name || 'Perdorues'

    // If user chose to show real name
    if (comment.profile?.show_real_name && comment.profile?.display_name) {
      return { name: comment.profile.display_name, isAnonymous: false, realName }
    }

    // Anonymous - but admin can see real name
    return { name: 'Perdorues', isAnonymous: true, realName }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <MessageCircle className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Komentet ({comments.length})
          </h3>
        </div>
      </div>

      {user ? (
        hasCommented ? (
          <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-center">
            <p className="text-gray-600 dark:text-gray-400">
              Ke lene nje koment per kete reviste. Faleminderit!
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/50 flex items-center justify-center flex-shrink-0">
                <User className="w-5 h-5 text-primary-600 dark:text-primary-400" />
              </div>
              <div className="flex-1">
                <div className="mb-2 text-xs text-gray-500 dark:text-gray-400">
                  Duke komentuar si: <span className="font-medium text-gray-700 dark:text-gray-300">
                    {userProfile?.show_real_name ? (userProfile?.display_name || user.email?.split('@')[0]) : 'Perdorues (anonim)'}
                  </span>
                </div>
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Shkruaj nje koment..."
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:border-primary-500 focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-800 outline-none resize-none transition-all"
                  rows={3}
                />
                <div className="flex justify-end mt-3">
                  <button
                    type="submit"
                    disabled={submitting || !newComment.trim()}
                    className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    {submitting ? 'Duke derguar...' : 'Dergo'}
                  </button>
                </div>
                {submitError && (
                  <p className="text-red-500 text-sm mt-2">{submitError}</p>
                )}
              </div>
            </div>
          </form>
        )
      ) : (
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-center">
          <p className="text-gray-600 dark:text-gray-400">
            <a href="/login" className="text-primary-600 dark:text-primary-400 hover:underline font-medium">
              Hyr ne llogari
            </a>
            {' '}per te lene nje koment
          </p>
        </div>
      )}

      <div className="divide-y divide-gray-200 dark:divide-gray-700">
        {loading ? (
          <div className="p-6 space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse flex gap-4">
                <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700" />
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-2" />
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
            <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
            <button
              onClick={fetchData}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Provo perseri
            </button>
          </div>
        ) : comments.length === 0 ? (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400">
            Nuk ka komente ende. Behu i pari qe komenton!
          </div>
        ) : (
          comments.map((comment) => {
            const { name, isAnonymous, realName } = getDisplayName(comment)

            return (
              <div key={comment.id} className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                <div className="flex gap-4">
                  <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-gray-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className={`font-medium truncate ${
                        !isAnonymous
                          ? 'text-primary-600 dark:text-primary-400'
                          : 'text-gray-900 dark:text-white'
                      }`}>
                        {name}
                      </span>

                      {/* Admin can see real name for anonymous users */}
                      {isAdmin && isAnonymous && realName !== 'Perdorues' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-xs rounded-full">
                          <Shield className="w-3 h-3" />
                          {realName}
                        </span>
                      )}

                      <span className="text-sm text-gray-400 dark:text-gray-500">
                        {formatDate(comment.created_at)}
                      </span>

                      {/* Action buttons */}
                      <div className="ml-auto flex items-center gap-1">
                        {/* User can edit their own comment */}
                        {user && comment.user_id === user.id && editingComment !== comment.id && (
                          <button
                            onClick={() => startEditing(comment)}
                            className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg transition-colors"
                            title="Ndrysho komentin"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}

                        {/* Delete button - for own comment or admin */}
                        {(isAdmin || (user && comment.user_id === user.id)) && editingComment !== comment.id && (
                          <button
                            onClick={() => handleDeleteComment(comment.id, user?.id === comment.user_id)}
                            disabled={deletingComment === comment.id}
                            className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50"
                            title="Fshi komentin"
                          >
                            {deletingComment === comment.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Edit mode or display mode */}
                    {editingComment === comment.id ? (
                      <div className="mt-2">
                        <textarea
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:border-primary-500 focus:ring-2 focus:ring-primary-200 dark:focus:ring-primary-800 outline-none resize-none transition-all text-sm"
                          rows={3}
                        />
                        <div className="flex justify-end gap-2 mt-2">
                          <button
                            onClick={cancelEditing}
                            disabled={savingEdit}
                            className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                          >
                            <X className="w-4 h-4" />
                            Anulo
                          </button>
                          <button
                            onClick={() => handleSaveEdit(comment.id)}
                            disabled={savingEdit || !editContent.trim()}
                            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 transition-colors"
                          >
                            {savingEdit ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Check className="w-4 h-4" />
                            )}
                            Ruaj
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap break-words">
                        {comment.content}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
