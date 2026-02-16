export interface Magazine {
  id: string
  title: string
  author: string
  pdf_url: string
  thumbnail_url: string | null
  created_at: string
  vote_count?: number
}

export interface Vote {
  id: string
  magazine_id: string
  user_id: string
  created_at: string
}

export interface Comment {
  id: string
  magazine_id: string
  user_id: string
  content: string
  created_at: string
  user_email?: string
}

export interface User {
  id: string
  email: string
}

export interface Profile {
  id: string
  user_id: string
  display_name: string | null
  show_real_name: boolean
  created_at: string
}
