
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.1'
  }
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "ai_usage": {
                  Row: {
                    "created_at": string,"feature": string,"id": string,"input_tokens": number,"model": string | null,"output_tokens": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"feature": string,"id"?: string,"input_tokens"?: number,"model"?: string | null,"output_tokens"?: number,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"feature"?: string,"id"?: string,"input_tokens"?: number,"model"?: string | null,"output_tokens"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_usage_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"badges": {
                  Row: {
                    "description": string,"id": number,"name": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"id"?: number,"name": string,"slug": string
                  }
                  Update: {
                    "description"?: string,"id"?: number,"name"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"bookmarks": {
                  Row: {
                    "chapter_id": string,"created_at": string,"id": string,"note": string | null,"scroll_pct": number,"story_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id": string,"created_at"?: string,"id"?: string,"note"?: string | null,"scroll_pct"?: number,"story_id": string,"user_id": string
                  }
                  Update: {
                    "chapter_id"?: string,"created_at"?: string,"id"?: string,"note"?: string | null,"scroll_pct"?: number,"story_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookmarks_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookmarks_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "stories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookmarks_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "story_rankings_weekly"
      referencedColumns: ["story_id"]
    },{
      foreignKeyName: "bookmarks_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"chapter_summaries": {
                  Row: {
                    "chapter_id": string,"content_hash": string,"entities": NonNullable<Json>,"story_id": string,"summary": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id": string,"content_hash": string,"entities"?: NonNullable<Json>,"story_id": string,"summary": string,"updated_at"?: string
                  }
                  Update: {
                    "chapter_id"?: string,"content_hash"?: string,"entities"?: NonNullable<Json>,"story_id"?: string,"summary"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chapter_summaries_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: true
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "chapter_summaries_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "stories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "chapter_summaries_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "story_rankings_weekly"
      referencedColumns: ["story_id"]
    }
                  ]
                },"chapter_votes": {
                  Row: {
                    "chapter_id": string,"created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id": string,"created_at"?: string,"user_id": string
                  }
                  Update: {
                    "chapter_id"?: string,"created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chapter_votes_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "chapter_votes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"chapters": {
                  Row: {
                    "ai_assisted": boolean,"author_note": string | null,"comment_count": number,"content": NonNullable<Json>,"content_html": string,"created_at": string,"id": string,"indexed_hash": string | null,"number": number,"published_at": string | null,"scheduled_for": string | null,"status": Database["public"]['Enums']["chapter_status"],"story_id": string,"title": string,"updated_at": string,"view_count": number,"vote_count": number,"word_count": number
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_assisted"?: boolean,"author_note"?: string | null,"comment_count"?: number,"content"?: NonNullable<Json>,"content_html"?: string,"created_at"?: string,"id"?: string,"indexed_hash"?: string | null,"number": number,"published_at"?: string | null,"scheduled_for"?: string | null,"status"?: Database["public"]['Enums']["chapter_status"],"story_id": string,"title": string,"updated_at"?: string,"view_count"?: number,"vote_count"?: number,"word_count"?: number
                  }
                  Update: {
                    "ai_assisted"?: boolean,"author_note"?: string | null,"comment_count"?: number,"content"?: NonNullable<Json>,"content_html"?: string,"created_at"?: string,"id"?: string,"indexed_hash"?: string | null,"number"?: number,"published_at"?: string | null,"scheduled_for"?: string | null,"status"?: Database["public"]['Enums']["chapter_status"],"story_id"?: string,"title"?: string,"updated_at"?: string,"view_count"?: number,"vote_count"?: number,"word_count"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "chapters_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "stories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "chapters_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "story_rankings_weekly"
      referencedColumns: ["story_id"]
    }
                  ]
                },"comment_rate_limits": {
                  Row: {
                    "request_count": number,"user_id": string,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "request_count": number,"user_id": string,"window_start": string
                  }
                  Update: {
                    "request_count"?: number,"user_id"?: string,"window_start"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "comment_rate_limits_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"comments": {
                  Row: {
                    "body": string,"chapter_id": string,"created_at": string,"hidden_by_reports": boolean,"id": string,"is_hidden": boolean,"parent_id": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"chapter_id": string,"created_at"?: string,"hidden_by_reports"?: boolean,"id"?: string,"is_hidden"?: boolean,"parent_id"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "body"?: string,"chapter_id"?: string,"created_at"?: string,"hidden_by_reports"?: boolean,"id"?: string,"is_hidden"?: boolean,"parent_id"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "comments_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"follows": {
                  Row: {
                    "created_at": string,"followee_id": string,"follower_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"followee_id": string,"follower_id": string
                  }
                  Update: {
                    "created_at"?: string,"followee_id"?: string,"follower_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "follows_followee_id_fkey"
      columns: ["followee_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "follows_follower_id_fkey"
      columns: ["follower_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"genres": {
                  Row: {
                    "id": number,"name": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: number,"name": string,"slug": string
                  }
                  Update: {
                    "id"?: number,"name"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"library_entries": {
                  Row: {
                    "added_at": string,"shelf": Database["public"]['Enums']["shelf"],"story_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_at"?: string,"shelf"?: Database["public"]['Enums']["shelf"],"story_id": string,"user_id": string
                  }
                  Update: {
                    "added_at"?: string,"shelf"?: Database["public"]['Enums']["shelf"],"story_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "library_entries_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "stories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "library_entries_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "story_rankings_weekly"
      referencedColumns: ["story_id"]
    },{
      foreignKeyName: "library_entries_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"moderation_actions": {
                  Row: {
                    "action": string,"created_at": string,"id": string,"moderator_id": string,"note": string | null,"target_id": string,"target_type": Database["public"]['Enums']["report_target"]
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"created_at"?: string,"id"?: string,"moderator_id": string,"note"?: string | null,"target_id": string,"target_type": Database["public"]['Enums']["report_target"]
                  }
                  Update: {
                    "action"?: string,"created_at"?: string,"id"?: string,"moderator_id"?: string,"note"?: string | null,"target_id"?: string,"target_type"?: Database["public"]['Enums']["report_target"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderation_actions_moderator_id_fkey"
      columns: ["moderator_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "actor_id": string | null,"chapter_id": string | null,"comment_id": string | null,"created_at": string,"id": string,"message": string | null,"read_at": string | null,"story_id": string | null,"type": Database["public"]['Enums']["notif_type"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"chapter_id"?: string | null,"comment_id"?: string | null,"created_at"?: string,"id"?: string,"message"?: string | null,"read_at"?: string | null,"story_id"?: string | null,"type": Database["public"]['Enums']["notif_type"],"user_id": string
                  }
                  Update: {
                    "actor_id"?: string | null,"chapter_id"?: string | null,"comment_id"?: string | null,"created_at"?: string,"id"?: string,"message"?: string | null,"read_at"?: string | null,"story_id"?: string | null,"type"?: Database["public"]['Enums']["notif_type"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_comment_id_fkey"
      columns: ["comment_id"]
isOneToOne: false
      referencedRelation: "comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "stories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "story_rankings_weekly"
      referencedColumns: ["story_id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_genres": {
                  Row: {
                    "genre_id": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "genre_id": number,"user_id": string
                  }
                  Update: {
                    "genre_id"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_genres_genre_id_fkey"
      columns: ["genre_id"]
isOneToOne: false
      referencedRelation: "genres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_genres_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"bio": string | null,"birthdate": string | null,"created_at": string,"daily_goal_words": number,"display_name": string | null,"email_prefs": NonNullable<Json>,"follower_count": number,"id": string,"reader_settings": NonNullable<Json>,"role": Database["public"]['Enums']["user_role"],"show_mature": boolean,"suspended_until": string | null,"updated_at": string,"username": string,"username_changed_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"bio"?: string | null,"birthdate"?: string | null,"created_at"?: string,"daily_goal_words"?: number,"display_name"?: string | null,"email_prefs"?: NonNullable<Json>,"follower_count"?: number,"id": string,"reader_settings"?: NonNullable<Json>,"role"?: Database["public"]['Enums']["user_role"],"show_mature"?: boolean,"suspended_until"?: string | null,"updated_at"?: string,"username": string,"username_changed_at"?: string | null
                  }
                  Update: {
                    "avatar_url"?: string | null,"bio"?: string | null,"birthdate"?: string | null,"created_at"?: string,"daily_goal_words"?: number,"display_name"?: string | null,"email_prefs"?: NonNullable<Json>,"follower_count"?: number,"id"?: string,"reader_settings"?: NonNullable<Json>,"role"?: Database["public"]['Enums']["user_role"],"show_mature"?: boolean,"suspended_until"?: string | null,"updated_at"?: string,"username"?: string,"username_changed_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"reading_days": {
                  Row: {
                    "day": string,"minutes": number,"user_id": string,"words_read": number
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"minutes"?: number,"user_id": string,"words_read"?: number
                  }
                  Update: {
                    "day"?: string,"minutes"?: number,"user_id"?: string,"words_read"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "reading_days_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reading_progress": {
                  Row: {
                    "chapter_id": string | null,"furthest_chapter_number": number,"scroll_pct": number,"story_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id"?: string | null,"furthest_chapter_number"?: number,"scroll_pct"?: number,"story_id": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "chapter_id"?: string | null,"furthest_chapter_number"?: number,"scroll_pct"?: number,"story_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reading_progress_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reading_progress_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "stories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reading_progress_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "story_rankings_weekly"
      referencedColumns: ["story_id"]
    },{
      foreignKeyName: "reading_progress_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reports": {
                  Row: {
                    "created_at": string,"handled_by": string | null,"id": string,"note": string | null,"reason": string,"reporter_id": string,"status": Database["public"]['Enums']["report_status"],"target_id": string,"target_type": Database["public"]['Enums']["report_target"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"handled_by"?: string | null,"id"?: string,"note"?: string | null,"reason": string,"reporter_id": string,"status"?: Database["public"]['Enums']["report_status"],"target_id": string,"target_type": Database["public"]['Enums']["report_target"]
                  }
                  Update: {
                    "created_at"?: string,"handled_by"?: string | null,"id"?: string,"note"?: string | null,"reason"?: string,"reporter_id"?: string,"status"?: Database["public"]['Enums']["report_status"],"target_id"?: string,"target_type"?: Database["public"]['Enums']["report_target"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_handled_by_fkey"
      columns: ["handled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reviews": {
                  Row: {
                    "body": string | null,"created_at": string,"rating": number,"story_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"rating": number,"story_id": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"rating"?: number,"story_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "stories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "story_rankings_weekly"
      referencedColumns: ["story_id"]
    },{
      foreignKeyName: "reviews_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"stories": {
                  Row: {
                    "author_id": string,"blurb": string | null,"chapter_count": number,"cover_url": string | null,"created_at": string,"follower_count": number,"id": string,"is_featured": boolean,"is_hidden": boolean,"is_published": boolean,"language": string,"last_chapter_at": string | null,"maturity": Database["public"]['Enums']["maturity"],"published_at": string | null,"rating_avg": number,"rating_count": number,"rights_confirmed": boolean,"search": unknown,"slug": string,"status": Database["public"]['Enums']["story_status"],"tags": (string)[],"title": string,"updated_at": string,"view_count": number,"vote_count": number,"word_count": number
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"blurb"?: string | null,"chapter_count"?: number,"cover_url"?: string | null,"created_at"?: string,"follower_count"?: number,"id"?: string,"is_featured"?: boolean,"is_hidden"?: boolean,"is_published"?: boolean,"language"?: string,"last_chapter_at"?: string | null,"maturity"?: Database["public"]['Enums']["maturity"],"published_at"?: string | null,"rating_avg"?: number,"rating_count"?: number,"rights_confirmed"?: boolean,"search"?: unknown,"slug": string,"status"?: Database["public"]['Enums']["story_status"],"tags"?: (string)[],"title": string,"updated_at"?: string,"view_count"?: number,"vote_count"?: number,"word_count"?: number
                  }
                  Update: {
                    "author_id"?: string,"blurb"?: string | null,"chapter_count"?: number,"cover_url"?: string | null,"created_at"?: string,"follower_count"?: number,"id"?: string,"is_featured"?: boolean,"is_hidden"?: boolean,"is_published"?: boolean,"language"?: string,"last_chapter_at"?: string | null,"maturity"?: Database["public"]['Enums']["maturity"],"published_at"?: string | null,"rating_avg"?: number,"rating_count"?: number,"rights_confirmed"?: boolean,"search"?: unknown,"slug"?: string,"status"?: Database["public"]['Enums']["story_status"],"tags"?: (string)[],"title"?: string,"updated_at"?: string,"view_count"?: number,"vote_count"?: number,"word_count"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "stories_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"story_bible": {
                  Row: {
                    "author_notes": string | null,"characters": NonNullable<Json>,"story_id": string,"style_profile": NonNullable<Json>,"updated_at": string,"voice_samples": NonNullable<Json>,"world_notes": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "author_notes"?: string | null,"characters"?: NonNullable<Json>,"story_id": string,"style_profile"?: NonNullable<Json>,"updated_at"?: string,"voice_samples"?: NonNullable<Json>,"world_notes"?: string | null
                  }
                  Update: {
                    "author_notes"?: string | null,"characters"?: NonNullable<Json>,"story_id"?: string,"style_profile"?: NonNullable<Json>,"updated_at"?: string,"voice_samples"?: NonNullable<Json>,"world_notes"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "story_bible_story_id_fkey"
      columns: ["story_id"]
isOneToOne: true
      referencedRelation: "stories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "story_bible_story_id_fkey"
      columns: ["story_id"]
isOneToOne: true
      referencedRelation: "story_rankings_weekly"
      referencedColumns: ["story_id"]
    }
                  ]
                },"story_chunks": {
                  Row: {
                    "chapter_id": string,"chapter_number": number,"chunk_index": number,"content": string,"embedding": string,"id": string,"story_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id": string,"chapter_number": number,"chunk_index": number,"content": string,"embedding": string,"id"?: string,"story_id": string
                  }
                  Update: {
                    "chapter_id"?: string,"chapter_number"?: number,"chunk_index"?: number,"content"?: string,"embedding"?: string,"id"?: string,"story_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "story_chunks_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "story_chunks_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "stories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "story_chunks_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "story_rankings_weekly"
      referencedColumns: ["story_id"]
    }
                  ]
                },"story_embeddings": {
                  Row: {
                    "embedding": string,"story_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "embedding": string,"story_id": string,"updated_at"?: string
                  }
                  Update: {
                    "embedding"?: string,"story_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "story_embeddings_story_id_fkey"
      columns: ["story_id"]
isOneToOne: true
      referencedRelation: "stories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "story_embeddings_story_id_fkey"
      columns: ["story_id"]
isOneToOne: true
      referencedRelation: "story_rankings_weekly"
      referencedColumns: ["story_id"]
    }
                  ]
                },"story_follows": {
                  Row: {
                    "created_at": string,"story_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"story_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"story_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "story_follows_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "stories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "story_follows_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "story_rankings_weekly"
      referencedColumns: ["story_id"]
    },{
      foreignKeyName: "story_follows_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"story_genres": {
                  Row: {
                    "genre_id": number,"story_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "genre_id": number,"story_id": string
                  }
                  Update: {
                    "genre_id"?: number,"story_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "story_genres_genre_id_fkey"
      columns: ["genre_id"]
isOneToOne: false
      referencedRelation: "genres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "story_genres_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "stories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "story_genres_story_id_fkey"
      columns: ["story_id"]
isOneToOne: false
      referencedRelation: "story_rankings_weekly"
      referencedColumns: ["story_id"]
    }
                  ]
                },"user_badges": {
                  Row: {
                    "badge_id": number,"earned_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "badge_id": number,"earned_at"?: string,"user_id": string
                  }
                  Update: {
                    "badge_id"?: number,"earned_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_badges_badge_id_fkey"
      columns: ["badge_id"]
isOneToOne: false
      referencedRelation: "badges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_badges_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "story_rankings_weekly": {
                  Row: {
                    "score": number | null,"story_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "award_badges":
{ Args: { "uid": string }; Returns: undefined
                           },
"consume_comment_rate_limit":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"current_streak":
{ Args: { "uid": string }; Returns: number
                           },
"increment_chapter_view":
{ Args: { "cid": string }; Returns: undefined
                           },
"is_staff":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_user_active":
{ Args: { "uid": string }; Returns: boolean
                           },
"library_with_progress":
{ Args: { "uid": string }; Returns: {
              "added_at": string,"author_display_name": string,"author_id": string,"author_username": string,"chapter_count": number,"chapters_read": number,"cover_url": string,"current_chapter_title": string,"followed_at": string,"has_library_entry": boolean,"is_following": boolean,"last_chapter_at": string,"last_read_at": string,"new_chapters": number,"resume_chapter_number": number,"scroll_pct": number,"shelf": Database["public"]['Enums']["shelf"],"slug": string,"story_id": string,"title": string
            }[]
                           },
"match_story_chunks":
{ Args: { "p_embedding": string,"p_k"?: number,"p_max_chapter": number,"p_story": string }; Returns: {
              "chapter_id": string,"chapter_number": number,"content": string,"similarity": number
            }[]
                           },
"my_stats":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"record_reading":
{ Args: { "p_seconds": number,"p_words": number }; Returns: undefined
                           },
"refresh_rankings":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"refresh_story_aggregates":
{ Args: { "sid": string }; Returns: undefined
                           },
"reorder_story_chapters":
{ Args: { "p_chapter_ids": (string)[],"p_story_id": string }; Returns: undefined
                           },
"search_stories_semantic":
{ Args: { "p_allow_mature": boolean,"p_embedding": string,"p_k"?: number }; Returns: {
              "similarity": number,"story_id": string
            }[]
                           },
"search_story_titles":
{ Args: { "search_term": string }; Returns: {
              "author_id": string,
"blurb": string | null,
"chapter_count": number,
"cover_url": string | null,
"created_at": string,
"follower_count": number,
"id": string,
"is_featured": boolean,
"is_hidden": boolean,
"is_published": boolean,
"language": string,
"last_chapter_at": string | null,
"maturity": Database["public"]['Enums']["maturity"],
"published_at": string | null,
"rating_avg": number,
"rating_count": number,
"rights_confirmed": boolean,
"search": unknown,
"slug": string,
"status": Database["public"]['Enums']["story_status"],
"tags": (string)[],
"title": string,
"updated_at": string,
"view_count": number,
"vote_count": number,
"word_count": number
            }[]
                          SetofOptions: {
        from: "*"
        to: "stories"
        isOneToOne: false
        isSetofReturn: true
      } },
"show_limit":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"show_trgm":
{ Args: { "": string }; Returns: (string)[]
                           },
"similar_stories":
{ Args: { "p_allow_mature": boolean,"p_k"?: number,"p_story": string }; Returns: {
              "similarity": number,"story_id": string
            }[]
                           }
          }
          Enums: {
            "chapter_status": "draft"|"scheduled"|"published","maturity": "everyone"|"teen"|"mature","notif_type": "new_chapter"|"comment_reply"|"chapter_comment"|"new_follower"|"story_follow"|"moderation","report_status": "pending"|"actioned"|"dismissed","report_target": "story"|"chapter"|"comment"|"profile","shelf": "reading"|"want_to_read"|"finished","story_status": "ongoing"|"completed"|"hiatus","user_role": "reader"|"writer"|"moderator"|"admin"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "chapter_status": ["draft", "scheduled", "published"],"maturity": ["everyone", "teen", "mature"],"notif_type": ["new_chapter", "comment_reply", "chapter_comment", "new_follower", "story_follow", "moderation"],"report_status": ["pending", "actioned", "dismissed"],"report_target": ["story", "chapter", "comment", "profile"],"shelf": ["reading", "want_to_read", "finished"],"story_status": ["ongoing", "completed", "hiatus"],"user_role": ["reader", "writer", "moderator", "admin"]
          }
        }
} as const
