// Database types for Roomie — auto-generated shape, kept in sync manually
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Required by @supabase/supabase-js v2.110 for typed query inference
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      chats: {
        Row: {
          created_at: string
          id: string
          updated_at: string
          user1_id: string
          user2_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          updated_at?: string
          user1_id: string
          user2_id: string
        }
        Update: {
          created_at?: string
          id?: string
          updated_at?: string
          user1_id?: string
          user2_id?: string
        }
      }
      listings: {
        Row: {
          amenities: string[]
          area: string | null
          available_from: string | null
          city: string
          created_at: string
          description: string
          hobbies_and_interests: string[]
          id: string
          is_active: boolean
          listing_type: string
          photos: string[]
          rent: number
          room_type: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amenities?: string[]
          area?: string | null
          available_from?: string | null
          city: string
          created_at?: string
          description?: string
          hobbies_and_interests?: string[]
          id?: string
          is_active?: boolean
          listing_type: string
          photos?: string[]
          rent?: number
          room_type?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amenities?: string[]
          area?: string | null
          available_from?: string | null
          city?: string
          created_at?: string
          description?: string
          hobbies_and_interests?: string[]
          id?: string
          is_active?: boolean
          listing_type?: string
          photos?: string[]
          rent?: number
          room_type?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
      }
      messages: {
        Row: {
          chat_id: string
          content: string
          created_at: string
          id: string
          is_read: boolean
          sender_id: string
        }
        Insert: {
          chat_id: string
          content: string
          created_at?: string
          id?: string
          is_read?: boolean
          sender_id: string
        }
        Update: {
          chat_id?: string
          content?: string
          created_at?: string
          id?: string
          is_read?: boolean
          sender_id?: string
        }
      }
      profiles: {
        Row: {
          age: number | null
          avatar_url: string | null
          bio: string | null
          city: string | null
          created_at: string
          diet: string | null
          drinking: string | null
          full_name: string
          gender: string | null
          id: string
          interests: string[]
          occupation: string | null
          pets: string | null
          sleep_schedule: string | null
          smoking: string | null
          updated_at: string
        }
        Insert: {
          age?: number | null
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          created_at?: string
          diet?: string | null
          drinking?: string | null
          full_name?: string
          gender?: string | null
          id: string
          interests?: string[]
          occupation?: string | null
          pets?: string | null
          sleep_schedule?: string | null
          smoking?: string | null
          updated_at?: string
        }
        Update: {
          age?: number | null
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          created_at?: string
          diet?: string | null
          drinking?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          interests?: string[]
          occupation?: string | null
          pets?: string | null
          sleep_schedule?: string | null
          smoking?: string | null
          updated_at?: string
        }
      }
      reviews: {
        Row: {
          comment: string
          created_at: string
          id: string
          rating: number
          reviewee_id: string
          reviewer_id: string
        }
        Insert: {
          comment?: string
          created_at?: string
          id?: string
          rating: number
          reviewee_id: string
          reviewer_id: string
        }
        Update: {
          comment?: string
          created_at?: string
          id?: string
          rating?: number
          reviewee_id?: string
          reviewer_id?: string
        }
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}

// Convenience row types
export type ListingRow = Database["public"]["Tables"]["listings"]["Row"]
export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"]
export type ReviewRow = Database["public"]["Tables"]["reviews"]["Row"]
export type ChatRow = Database["public"]["Tables"]["chats"]["Row"]
export type MessageRow = Database["public"]["Tables"]["messages"]["Row"]
