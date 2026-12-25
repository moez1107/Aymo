export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_otp_challenges: {
        Row: {
          attempts: number
          code_hash: string
          consumed_at: string | null
          created_at: string
          expires_at: string
          id: string
          ip_hash: string
          purpose: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          ip_hash?: string
          purpose: string
          user_id: string
        }
        Update: {
          attempts?: number
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          ip_hash?: string
          purpose?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_security_config: {
        Row: {
          email: string
          enrolled_at: string | null
          last_totp_step: number | null
          pending_totp_secret_enc: string | null
          totp_enabled: boolean
          totp_secret_enc: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          email?: string
          enrolled_at?: string | null
          last_totp_step?: number | null
          pending_totp_secret_enc?: string | null
          totp_enabled?: boolean
          totp_secret_enc?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          email?: string
          enrolled_at?: string | null
          last_totp_step?: number | null
          pending_totp_secret_enc?: string | null
          totp_enabled?: boolean
          totp_secret_enc?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_security_logs: {
        Row: {
          created_at: string
          detail: string | null
          device_label: string
          event_type: string
          id: string
          ip_preview: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string | null
          device_label?: string
          event_type: string
          id?: string
          ip_preview?: string
          status: string
          user_id: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          device_label?: string
          event_type?: string
          id?: string
          ip_preview?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_trusted_devices: {
        Row: {
          created_at: string
          device_hash: string
          device_label: string
          expires_at: string
          id: string
          ip_hash: string
          ip_preview: string
          last_seen_at: string
          revoked_at: string | null
          user_agent_short: string
          user_id: string
          verified_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_hash: string
          device_label?: string
          expires_at: string
          id?: string
          ip_hash: string
          ip_preview?: string
          last_seen_at?: string
          revoked_at?: string | null
          user_agent_short?: string
          user_id: string
          verified_at?: string
        }
        Update: {
          created_at?: string
          device_hash?: string
          device_label?: string
          expires_at?: string
          id?: string
          ip_hash?: string
          ip_preview?: string
          last_seen_at?: string
          revoked_at?: string | null
          user_agent_short?: string
          user_id?: string
          verified_at?: string
        }
        Relationships: []
      }
      analytics_events: {
        Row: {
          created_at: string
          event: string
          id: string
          meta: NonNullable<Json>
          path: string
          referrer: string | null
          session_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event?: string
          id?: string
          meta?: NonNullable<Json>
          path: string
          referrer?: string | null
          session_id?: string | null
        }
        Update: {
          created_at?: string
          event?: string
          id?: string
          meta?: NonNullable<Json>
          path?: string
          referrer?: string | null
          session_id?: string | null
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity_id: string | null
          entity_type: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type: string
          id?: string
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type?: string
          id?: string
        }
        Relationships: []
      }
      automation_logs: {
        Row: {
          channel: string
          client_id: string | null
          created_at: string
          error_message: string | null
          event_type: string
          id: string
          provider_message_id: string | null
          recipient: string
          status: string
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          channel: string
          client_id?: string | null
          created_at?: string
          error_message?: string | null
          event_type: string
          id?: string
          provider_message_id?: string | null
          recipient?: string
          status: string
          subject?: string | null
        }
        Update: {
          channel?: string
          client_id?: string | null
          created_at?: string
          error_message?: string | null
          event_type?: string
          id?: string
          provider_message_id?: string | null
          recipient?: string
          status?: string
          subject?: string | null
        }
        Relationships: []
      }
      backlinks: {
        Row: {
          anchor_text: string | null
          data_provider: string | null
          first_seen_at: string | null
          id: string
          last_checked_at: string | null
          referring_domain: string
          rel_type: string | null
          source_url: string
          status: string
          target_url: string
        }
        ComputedFields: never
        Insert: {
          anchor_text?: string | null
          data_provider?: string | null
          first_seen_at?: string | null
          id?: string
          last_checked_at?: string | null
          referring_domain: string
          rel_type?: string | null
          source_url: string
          status?: string
          target_url: string
        }
        Update: {
          anchor_text?: string | null
          data_provider?: string | null
          first_seen_at?: string | null
          id?: string
          last_checked_at?: string | null
          referring_domain?: string
          rel_type?: string | null
          source_url?: string
          status?: string
          target_url?: string
        }
        Relationships: []
      }
      backup_logs: {
        Row: {
          created_at: string
          drive_file_id: string | null
          drive_folder_url: string | null
          duration_ms: number | null
          error_message: string | null
          file_name: string | null
          file_size_bytes: number | null
          id: string
          row_counts: NonNullable<Json>
          status: string
          tables_included: string[]
          target_email: string
          total_rows: number
          triggered_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          drive_file_id?: string | null
          drive_folder_url?: string | null
          duration_ms?: number | null
          error_message?: string | null
          file_name?: string | null
          file_size_bytes?: number | null
          id?: string
          row_counts?: NonNullable<Json>
          status: string
          tables_included?: string[]
          target_email?: string
          total_rows?: number
          triggered_by: string
        }
        Update: {
          created_at?: string
          drive_file_id?: string | null
          drive_folder_url?: string | null
          duration_ms?: number | null
          error_message?: string | null
          file_name?: string | null
          file_size_bytes?: number | null
          id?: string
          row_counts?: NonNullable<Json>
          status?: string
          tables_included?: string[]
          target_email?: string
          total_rows?: number
          triggered_by?: string
        }
        Relationships: []
      }
      backup_settings: {
        Row: {
          drive_folder_id: string | null
          drive_folder_name: string
          enabled: boolean
          encrypt_archives: boolean
          google_connected: boolean
          google_refresh_token_enc: string | null
          id: string
          last_error: string | null
          last_run_at: string | null
          last_status: string | null
          retention_days: number
          schedule_hour_pkt: number
          selected_tables: string[]
          target_email: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          drive_folder_id?: string | null
          drive_folder_name?: string
          enabled?: boolean
          encrypt_archives?: boolean
          google_connected?: boolean
          google_refresh_token_enc?: string | null
          id: string
          last_error?: string | null
          last_run_at?: string | null
          last_status?: string | null
          retention_days?: number
          schedule_hour_pkt?: number
          selected_tables?: string[]
          target_email?: string
          updated_at?: string
        }
        Update: {
          drive_folder_id?: string | null
          drive_folder_name?: string
          enabled?: boolean
          encrypt_archives?: boolean
          google_connected?: boolean
          google_refresh_token_enc?: string | null
          id?: string
          last_error?: string | null
          last_run_at?: string | null
          last_status?: string | null
          retention_days?: number
          schedule_hour_pkt?: number
          selected_tables?: string[]
          target_email?: string
          updated_at?: string
        }
        Relationships: []
      }
      bing_data: {
        Row: {
          avg_position: number | null
          clicks: number
          crawl_status: string | null
          date_end: string
          date_start: string
          id: string
          impressions: number
          page_url: string | null
          property_url: string
          query: string | null
          synced_at: string
        }
        ComputedFields: never
        Insert: {
          avg_position?: number | null
          clicks?: number
          crawl_status?: string | null
          date_end: string
          date_start: string
          id?: string
          impressions?: number
          page_url?: string | null
          property_url: string
          query?: string | null
          synced_at?: string
        }
        Update: {
          avg_position?: number | null
          clicks?: number
          crawl_status?: string | null
          date_end?: string
          date_start?: string
          id?: string
          impressions?: number
          page_url?: string | null
          property_url?: string
          query?: string | null
          synced_at?: string
        }
        Relationships: []
      }
      blog_comments: {
        Row: {
          approved: boolean
          author_email: string | null
          author_name: string
          body: string
          created_at: string
          id: string
          post_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          author_email?: string | null
          author_name: string
          body: string
          created_at?: string
          id?: string
          post_id: string
          user_id?: string | null
        }
        Update: {
          approved?: boolean
          author_email?: string | null
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "blog_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "blog_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_posts: {
        Row: {
          author: string | null
          content: string | null
          content_format: string
          cover_url: string | null
          created_at: string
          excerpt: string | null
          id: string
          like_count: number
          meta_description: string | null
          meta_keywords: string | null
          meta_title: string | null
          og_description: string | null
          og_image: string | null
          og_title: string | null
          published: boolean
          published_at: string | null
          reading_time_mins: number | null
          slug: string
          sort_order: number
          tags: string[]
          title: string
          updated_at: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          content?: string | null
          content_format?: string
          cover_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          like_count?: number
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          og_description?: string | null
          og_image?: string | null
          og_title?: string | null
          published?: boolean
          published_at?: string | null
          reading_time_mins?: number | null
          slug: string
          sort_order?: number
          tags?: string[]
          title: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          author?: string | null
          content?: string | null
          content_format?: string
          cover_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          like_count?: number
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          og_description?: string | null
          og_image?: string | null
          og_title?: string | null
          published?: boolean
          published_at?: string | null
          reading_time_mins?: number | null
          slug?: string
          sort_order?: number
          tags?: string[]
          title?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: []
      }
      bookings: {
        Row: {
          company: string | null
          created_at: string
          email: string
          id: string
          is_read: boolean
          meeting_type: string | null
          name: string
          notes: string | null
          phone: string | null
          preferred_date: string | null
          preferred_time: string | null
          service: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          created_at?: string
          email: string
          id?: string
          is_read?: boolean
          meeting_type?: string | null
          name: string
          notes?: string | null
          phone?: string | null
          preferred_date?: string | null
          preferred_time?: string | null
          service?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          company?: string | null
          created_at?: string
          email?: string
          id?: string
          is_read?: boolean
          meeting_type?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          preferred_date?: string | null
          preferred_time?: string | null
          service?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      brand_settings: {
        Row: {
          brand_colors: NonNullable<Json>
          brand_description: string | null
          brand_history: string | null
          brand_logo: string | null
          brand_name: string
          brand_tagline: string | null
          business_email: string | null
          business_experience: string
          business_hours: NonNullable<Json>
          business_phone: string | null
          company_images: NonNullable<Json>
          default_og_image: string | null
          default_seo_description: string
          default_seo_title: string
          id: string
          organization_schema: NonNullable<Json>
          primary_address: string | null
          social_profiles: NonNullable<Json>
          updated_at: string
          updated_by: string | null
          website_url: string
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          brand_colors?: NonNullable<Json>
          brand_description?: string | null
          brand_history?: string | null
          brand_logo?: string | null
          brand_name?: string
          brand_tagline?: string | null
          business_email?: string | null
          business_experience?: string
          business_hours?: NonNullable<Json>
          business_phone?: string | null
          company_images?: NonNullable<Json>
          default_og_image?: string | null
          default_seo_description?: string
          default_seo_title?: string
          id?: string
          organization_schema?: NonNullable<Json>
          primary_address?: string | null
          social_profiles?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
          website_url?: string
          whatsapp_number?: string | null
        }
        Update: {
          brand_colors?: NonNullable<Json>
          brand_description?: string | null
          brand_history?: string | null
          brand_logo?: string | null
          brand_name?: string
          brand_tagline?: string | null
          business_email?: string | null
          business_experience?: string
          business_hours?: NonNullable<Json>
          business_phone?: string | null
          company_images?: NonNullable<Json>
          default_og_image?: string | null
          default_seo_description?: string
          default_seo_title?: string
          id?: string
          organization_schema?: NonNullable<Json>
          primary_address?: string | null
          social_profiles?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
          website_url?: string
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      business_locations: {
        Row: {
          available_services: string[]
          business_hours: string | null
          canonical_url: string | null
          city: string
          country: string
          created_at: string
          description: string | null
          email: string | null
          google_business_profile_url: string | null
          google_maps_url: string | null
          id: string
          images: string[]
          is_active: boolean
          latitude: number | null
          longitude: number | null
          meta_description: string | null
          name: string
          phone: string | null
          postal_code: string | null
          province: string | null
          schema_json: NonNullable<Json>
          seo_title: string | null
          slug: string
          updated_at: string
          verification_status: string
          verified_address: string | null
        }
        ComputedFields: never
        Insert: {
          available_services?: string[]
          business_hours?: string | null
          canonical_url?: string | null
          city: string
          country?: string
          created_at?: string
          description?: string | null
          email?: string | null
          google_business_profile_url?: string | null
          google_maps_url?: string | null
          id?: string
          images?: string[]
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
          meta_description?: string | null
          name: string
          phone?: string | null
          postal_code?: string | null
          province?: string | null
          schema_json?: NonNullable<Json>
          seo_title?: string | null
          slug: string
          updated_at?: string
          verification_status?: string
          verified_address?: string | null
        }
        Update: {
          available_services?: string[]
          business_hours?: string | null
          canonical_url?: string | null
          city?: string
          country?: string
          created_at?: string
          description?: string | null
          email?: string | null
          google_business_profile_url?: string | null
          google_maps_url?: string | null
          id?: string
          images?: string[]
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
          meta_description?: string | null
          name?: string
          phone?: string | null
          postal_code?: string | null
          province?: string | null
          schema_json?: NonNullable<Json>
          seo_title?: string | null
          slug?: string
          updated_at?: string
          verification_status?: string
          verified_address?: string | null
        }
        Relationships: []
      }
      calculator_options: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_base: boolean
          label: string
          price_pkr: number
          price_usd: number
          published: boolean
          service: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_base?: boolean
          label: string
          price_pkr?: number
          price_usd?: number
          published?: boolean
          service: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_base?: boolean
          label?: string
          price_pkr?: number
          price_usd?: number
          published?: boolean
          service?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      case_studies: {
        Row: {
          category: string | null
          client: string | null
          cover_url: string | null
          created_at: string
          id: string
          link_url: string | null
          published: boolean
          results: string | null
          sort_order: number
          summary: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          client?: string | null
          cover_url?: string | null
          created_at?: string
          id?: string
          link_url?: string | null
          published?: boolean
          results?: string | null
          sort_order?: number
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          client?: string | null
          cover_url?: string | null
          created_at?: string
          id?: string
          link_url?: string | null
          published?: boolean
          results?: string | null
          sort_order?: number
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      change_requests: {
        Row: {
          additional_cost: number | null
          admin_notes: string | null
          attachment_url: string | null
          client_id: string
          created_at: string
          currency: string
          description: string
          estimated_hours: number | null
          id: string
          priority: string
          project_id: string
          resolved_at: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          additional_cost?: number | null
          admin_notes?: string | null
          attachment_url?: string | null
          client_id: string
          created_at?: string
          currency?: string
          description: string
          estimated_hours?: number | null
          id?: string
          priority?: string
          project_id: string
          resolved_at?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          additional_cost?: number | null
          admin_notes?: string | null
          attachment_url?: string | null
          client_id?: string
          created_at?: string
          currency?: string
          description?: string
          estimated_hours?: number | null
          id?: string
          priority?: string
          project_id?: string
          resolved_at?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "change_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "portal_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_requests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          attachment_url: string | null
          body: string
          conversation_id: string
          created_at: string
          edited_at: string | null
          file_mime: string | null
          file_name: string | null
          file_size: number | null
          file_url: string | null
          id: string
          is_deleted: boolean
          message_type: string
          reply_to_id: string | null
          sender_id: string
          sender_name: string | null
          voice_duration: number | null
        }
        ComputedFields: never
        Insert: {
          attachment_url?: string | null
          body: string
          conversation_id: string
          created_at?: string
          edited_at?: string | null
          file_mime?: string | null
          file_name?: string | null
          file_size?: number | null
          file_url?: string | null
          id?: string
          is_deleted?: boolean
          message_type?: string
          reply_to_id?: string | null
          sender_id: string
          sender_name?: string | null
          voice_duration?: number | null
        }
        Update: {
          attachment_url?: string | null
          body?: string
          conversation_id?: string
          created_at?: string
          edited_at?: string | null
          file_mime?: string | null
          file_name?: string | null
          file_size?: number | null
          file_url?: string | null
          id?: string
          is_deleted?: boolean
          message_type?: string
          reply_to_id?: string | null
          sender_id?: string
          sender_name?: string | null
          voice_duration?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_pinned_messages: {
        Row: {
          conversation_id: string
          id: string
          message_id: string
          pinned_at: string
          pinned_by: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          id?: string
          message_id: string
          pinned_at?: string
          pinned_by: string
        }
        Update: {
          conversation_id?: string
          id?: string
          message_id?: string
          pinned_at?: string
          pinned_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_pinned_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_pinned_messages_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_reactions: {
        Row: {
          conversation_id: string
          created_at: string
          emoji: string
          id: string
          message_id: string
          user_id: string
          user_name: string | null
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          user_id: string
          user_name?: string | null
        }
        Update: {
          conversation_id?: string
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          user_id?: string
          user_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_reactions_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_read_receipts: {
        Row: {
          conversation_id: string
          id: string
          message_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          id?: string
          message_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          id?: string
          message_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_read_receipts_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_read_receipts_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      client_activities: {
        Row: {
          action: string
          actor: string
          client_id: string
          created_at: string
          description: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string
          client_id: string
          created_at?: string
          description?: string | null
          id?: string
        }
        Update: {
          action?: string
          actor?: string
          client_id?: string
          created_at?: string
          description?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_activities_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "portal_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_approvals: {
        Row: {
          client_id: string
          client_notes: string | null
          created_at: string
          description: string | null
          expires_at: string | null
          file_url: string | null
          id: string
          kind: string
          preview_url: string | null
          project_id: string
          responded_at: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          client_notes?: string | null
          created_at?: string
          description?: string | null
          expires_at?: string | null
          file_url?: string | null
          id?: string
          kind?: string
          preview_url?: string | null
          project_id: string
          responded_at?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          client_notes?: string | null
          created_at?: string
          description?: string | null
          expires_at?: string | null
          file_url?: string | null
          id?: string
          kind?: string
          preview_url?: string | null
          project_id?: string
          responded_at?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_approvals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "portal_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_approvals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      client_billing_requests: {
        Row: {
          admin_notes: string | null
          amount: number | null
          attachment_url: string | null
          client_id: string
          created_at: string
          currency: string
          description: string | null
          id: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          amount?: number | null
          attachment_url?: string | null
          client_id: string
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          amount?: number | null
          attachment_url?: string | null
          client_id?: string
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_billing_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "portal_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_change_requests: {
        Row: {
          admin_response: string | null
          client_id: string
          created_at: string
          description: string
          estimated_cost: number | null
          id: string
          project_id: string | null
          status: string
          title: string
          updated_at: string
          urgency: string
        }
        ComputedFields: never
        Insert: {
          admin_response?: string | null
          client_id: string
          created_at?: string
          description: string
          estimated_cost?: number | null
          id?: string
          project_id?: string | null
          status?: string
          title: string
          updated_at?: string
          urgency?: string
        }
        Update: {
          admin_response?: string | null
          client_id?: string
          created_at?: string
          description?: string
          estimated_cost?: number | null
          id?: string
          project_id?: string | null
          status?: string
          title?: string
          updated_at?: string
          urgency?: string
        }
        Relationships: []
      }
      client_contracts: {
        Row: {
          client_id: string
          contract_key: string
          contract_type: string
          created_at: string
          id: string
          signature_hash: string | null
          signed_at: string | null
          signer_name: string | null
          status: string
          summary: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          contract_key: string
          contract_type?: string
          created_at?: string
          id?: string
          signature_hash?: string | null
          signed_at?: string | null
          signer_name?: string | null
          status?: string
          summary?: string
          title: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          contract_key?: string
          contract_type?: string
          created_at?: string
          id?: string
          signature_hash?: string | null
          signed_at?: string | null
          signer_name?: string | null
          status?: string
          summary?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      client_documents: {
        Row: {
          client_id: string
          created_at: string
          description: string | null
          file_size: number | null
          file_type: string | null
          id: string
          name: string
          project_id: string | null
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          description?: string | null
          file_size?: number | null
          file_type?: string | null
          id?: string
          name: string
          project_id?: string | null
          updated_at?: string
          url: string
        }
        Update: {
          client_id?: string
          created_at?: string
          description?: string | null
          file_size?: number | null
          file_type?: string | null
          id?: string
          name?: string
          project_id?: string | null
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_documents_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "portal_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      client_messages: {
        Row: {
          body: string
          client_id: string
          created_at: string
          id: string
          important: boolean
          is_read: boolean
          sender: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          client_id: string
          created_at?: string
          id?: string
          important?: boolean
          is_read?: boolean
          sender?: string
          subject: string
          updated_at?: string
        }
        Update: {
          body?: string
          client_id?: string
          created_at?: string
          id?: string
          important?: boolean
          is_read?: boolean
          sender?: string
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_messages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "portal_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_notifications: {
        Row: {
          body: string | null
          client_id: string
          created_at: string
          id: string
          is_read: boolean
          kind: string
          link: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          client_id: string
          created_at?: string
          id?: string
          is_read?: boolean
          kind?: string
          link?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          client_id?: string
          created_at?: string
          id?: string
          is_read?: boolean
          kind?: string
          link?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_notifications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "portal_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_tasks: {
        Row: {
          assignee: string | null
          client_id: string
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          priority: string
          progress: number
          project_id: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignee?: string | null
          client_id: string
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          progress?: number
          project_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assignee?: string | null
          client_id?: string
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          progress?: number
          project_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_tasks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "portal_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          created_at: string
          id: string
          logo_url: string | null
          name: string
          published: boolean
          sort_order: number
          updated_at: string
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          logo_url?: string | null
          name: string
          published?: boolean
          sort_order?: number
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          logo_url?: string | null
          name?: string
          published?: boolean
          sort_order?: number
          updated_at?: string
          website_url?: string | null
        }
        Relationships: []
      }
      competitors: {
        Row: {
          created_at: string
          data_provider: string | null
          domain: string
          id: string
          last_checked_at: string | null
          market: string | null
          name: string
          notes: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_provider?: string | null
          domain: string
          id?: string
          last_checked_at?: string | null
          market?: string | null
          name: string
          notes?: string | null
        }
        Update: {
          created_at?: string
          data_provider?: string | null
          domain?: string
          id?: string
          last_checked_at?: string | null
          market?: string | null
          name?: string
          notes?: string | null
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          is_read: boolean
          message: string
          name: string
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_read?: boolean
          message: string
          name: string
          subject?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_read?: boolean
          message?: string
          name?: string
          subject?: string | null
        }
        Relationships: []
      }
      conversation_participants: {
        Row: {
          conversation_id: string
          created_at: string
          display_name: string | null
          id: string
          is_muted: boolean
          joined_at: string
          kind: string
          last_read_at: string | null
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          display_name?: string | null
          id?: string
          is_muted?: boolean
          joined_at?: string
          kind?: string
          last_read_at?: string | null
          role?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          display_name?: string | null
          id?: string
          is_muted?: boolean
          joined_at?: string
          kind?: string
          last_read_at?: string | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_participants_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          avatar_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_archived: boolean
          kind: string
          last_message_at: string
          project_id: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_archived?: boolean
          kind?: string
          last_message_at?: string
          project_id?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_archived?: boolean
          kind?: string
          last_message_at?: string
          project_id?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      design_requests: {
        Row: {
          brief: string | null
          client_approved: boolean
          created_at: string
          due_date: string | null
          figma_url: string | null
          file_url: string | null
          id: string
          kind: string
          preview_url: string | null
          project_id: string | null
          revision_notes: string | null
          staff_id: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brief?: string | null
          client_approved?: boolean
          created_at?: string
          due_date?: string | null
          figma_url?: string | null
          file_url?: string | null
          id?: string
          kind?: string
          preview_url?: string | null
          project_id?: string | null
          revision_notes?: string | null
          staff_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          brief?: string | null
          client_approved?: boolean
          created_at?: string
          due_date?: string | null
          figma_url?: string | null
          file_url?: string | null
          id?: string
          kind?: string
          preview_url?: string | null
          project_id?: string | null
          revision_notes?: string | null
          staff_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "design_requests_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "design_requests_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      dev_bugs: {
        Row: {
          created_at: string
          description: string | null
          id: string
          project_id: string | null
          severity: string
          staff_id: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          project_id?: string | null
          severity?: string
          staff_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          project_id?: string | null
          severity?: string
          staff_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dev_bugs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dev_bugs_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      email_log: {
        Row: {
          created_at: string
          error: string | null
          error_message: string | null
          id: string
          metadata: Json | null
          provider_id: string | null
          sent_at: string | null
          status: string
          subject: string
          template_key: string | null
          template_slug: string | null
          to_email: string
          to_name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          error_message?: string | null
          id?: string
          metadata?: Json | null
          provider_id?: string | null
          sent_at?: string | null
          status?: string
          subject: string
          template_key?: string | null
          template_slug?: string | null
          to_email: string
          to_name?: string | null
        }
        Update: {
          created_at?: string
          error?: string | null
          error_message?: string | null
          id?: string
          metadata?: Json | null
          provider_id?: string | null
          sent_at?: string | null
          status?: string
          subject?: string
          template_key?: string | null
          template_slug?: string | null
          to_email?: string
          to_name?: string | null
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          active: boolean
          body_html: string
          created_at: string
          enabled: boolean
          html_body: string | null
          id: string
          key: string
          label: string
          name: string | null
          slug: string | null
          subject: string
          text_body: string | null
          updated_at: string
          variables: string[]
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body_html: string
          created_at?: string
          enabled?: boolean
          html_body?: string | null
          id?: string
          key: string
          label: string
          name?: string | null
          slug?: string | null
          subject: string
          text_body?: string | null
          updated_at?: string
          variables?: string[]
        }
        Update: {
          active?: boolean
          body_html?: string
          created_at?: string
          enabled?: boolean
          html_body?: string | null
          id?: string
          key?: string
          label?: string
          name?: string | null
          slug?: string | null
          subject?: string
          text_body?: string | null
          updated_at?: string
          variables?: string[]
        }
        Relationships: []
      }
      faqs: {
        Row: {
          answer: string
          category: string | null
          created_at: string
          id: string
          published: boolean
          question: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          category?: string | null
          created_at?: string
          id?: string
          published?: boolean
          question: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          answer?: string
          category?: string | null
          created_at?: string
          id?: string
          published?: boolean
          question?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      integration_credentials: {
        Row: {
          category: string
          enabled: boolean
          is_secret: boolean
          key: string
          label: string
          masked_hint: string
          secret_enc: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          enabled?: boolean
          is_secret?: boolean
          key: string
          label: string
          masked_hint?: string
          secret_enc: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          category?: string
          enabled?: boolean
          is_secret?: boolean
          key?: string
          label?: string
          masked_hint?: string
          secret_enc?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      integration_sync_logs: {
        Row: {
          created_at: string
          id: string
          integration_id: string | null
          message: string | null
          records_synced: number
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          integration_id?: string | null
          message?: string | null
          records_synced?: number
          status: string
        }
        Update: {
          created_at?: string
          id?: string
          integration_id?: string | null
          message?: string | null
          records_synced?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_sync_logs_integration_id_fkey"
            columns: ["integration_id"]
            isOneToOne: false
            referencedRelation: "integrations"
            referencedColumns: ["id"]
          },
        ]
      }
      integrations: {
        Row: {
          config_public: NonNullable<Json>
          id: string
          last_error: string | null
          last_synced_at: string | null
          name: string
          property_url: string | null
          provider: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          config_public?: NonNullable<Json>
          id: string
          last_error?: string | null
          last_synced_at?: string | null
          name: string
          property_url?: string | null
          provider: string
          status?: string
          updated_at?: string
        }
        Update: {
          config_public?: NonNullable<Json>
          id?: string
          last_error?: string | null
          last_synced_at?: string | null
          name?: string
          property_url?: string | null
          provider?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      invoices: {
        Row: {
          amount_paid: number
          client_email: string | null
          client_id: string | null
          client_name: string
          created_at: string
          currency: string
          due_date: string | null
          id: string
          items: NonNullable<Json>
          notes: string | null
          number: string
          paid_at: string | null
          payment_method: string
          proposal_id: string | null
          share_token: string
          status: string
          stripe_url: string | null
          subtotal: number
          tax: number
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number
          client_email?: string | null
          client_id?: string | null
          client_name: string
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          items?: NonNullable<Json>
          notes?: string | null
          number: string
          paid_at?: string | null
          payment_method?: string
          proposal_id?: string | null
          share_token?: string
          status?: string
          stripe_url?: string | null
          subtotal?: number
          tax?: number
          total?: number
          updated_at?: string
        }
        Update: {
          amount_paid?: number
          client_email?: string | null
          client_id?: string | null
          client_name?: string
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          items?: NonNullable<Json>
          notes?: string | null
          number?: string
          paid_at?: string | null
          payment_method?: string
          proposal_id?: string | null
          share_token?: string
          status?: string
          stripe_url?: string | null
          subtotal?: number
          tax?: number
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "portal_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_notes: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          lead_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          kind?: string
          lead_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          lead_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_notes_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          company: string | null
          created_at: string
          email: string
          id: string
          name: string
          next_follow_up: string | null
          notes: string | null
          phone: string | null
          priority: string
          service: string | null
          source: string
          stage: string
          updated_at: string
          value_usd: number
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          created_at?: string
          email: string
          id?: string
          name: string
          next_follow_up?: string | null
          notes?: string | null
          phone?: string | null
          priority?: string
          service?: string | null
          source?: string
          stage?: string
          updated_at?: string
          value_usd?: number
        }
        Update: {
          company?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string
          next_follow_up?: string | null
          notes?: string | null
          phone?: string | null
          priority?: string
          service?: string | null
          source?: string
          stage?: string
          updated_at?: string
          value_usd?: number
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
          source: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          source?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          source?: string | null
          status?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          email_chat_mentions: boolean
          email_invoice_sent: boolean
          email_marketing: boolean
          email_project_updates: boolean
          email_support_replies: boolean
          push_chat_messages: boolean
          push_project_updates: boolean
          push_task_assignments: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          email_chat_mentions?: boolean
          email_invoice_sent?: boolean
          email_marketing?: boolean
          email_project_updates?: boolean
          email_support_replies?: boolean
          push_chat_messages?: boolean
          push_project_updates?: boolean
          push_task_assignments?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          email_chat_mentions?: boolean
          email_invoice_sent?: boolean
          email_marketing?: boolean
          email_project_updates?: boolean
          email_support_replies?: boolean
          push_chat_messages?: boolean
          push_project_updates?: boolean
          push_task_assignments?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      page_sections: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          label: string
          page: string
          section_key: string
          settings: NonNullable<Json>
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          label: string
          page?: string
          section_key: string
          settings?: NonNullable<Json>
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          label?: string
          page?: string
          section_key?: string
          settings?: NonNullable<Json>
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      page_seo: {
        Row: {
          canonical_url: string | null
          created_at: string
          id: string
          label: string
          meta_description: string | null
          meta_keywords: string | null
          meta_title: string | null
          noindex: boolean
          og_description: string | null
          og_image: string | null
          og_title: string | null
          path: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          canonical_url?: string | null
          created_at?: string
          id?: string
          label: string
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          noindex?: boolean
          og_description?: string | null
          og_image?: string | null
          og_title?: string | null
          path: string
          updated_at?: string
        }
        Update: {
          canonical_url?: string | null
          created_at?: string
          id?: string
          label?: string
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          noindex?: boolean
          og_description?: string | null
          og_image?: string | null
          og_title?: string | null
          path?: string
          updated_at?: string
        }
        Relationships: []
      }
      payment_transactions: {
        Row: {
          amount: number
          client_id: string | null
          created_at: string
          currency: string
          gateway: string
          gateway_tx_id: string | null
          id: string
          invoice_id: string | null
          notes: string | null
          paid_at: string | null
          payment_method: string | null
          proof_url: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          client_id?: string | null
          created_at?: string
          currency?: string
          gateway?: string
          gateway_tx_id?: string | null
          id?: string
          invoice_id?: string | null
          notes?: string | null
          paid_at?: string | null
          payment_method?: string | null
          proof_url?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          client_id?: string | null
          created_at?: string
          currency?: string
          gateway?: string
          gateway_tx_id?: string | null
          id?: string
          invoice_id?: string | null
          notes?: string | null
          paid_at?: string | null
          payment_method?: string | null
          proof_url?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "portal_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_transactions_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      portal_clients: {
        Row: {
          active: boolean
          address: string | null
          admin_notes: string | null
          am_id: string | null
          avatar_url: string | null
          company: string | null
          created_at: string
          email: string
          id: string
          last_seen_at: string | null
          name: string
          phone: string | null
          updated_at: string
          user_id: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          address?: string | null
          admin_notes?: string | null
          am_id?: string | null
          avatar_url?: string | null
          company?: string | null
          created_at?: string
          email: string
          id?: string
          last_seen_at?: string | null
          name: string
          phone?: string | null
          updated_at?: string
          user_id?: string | null
          website?: string | null
        }
        Update: {
          active?: boolean
          address?: string | null
          admin_notes?: string | null
          am_id?: string | null
          avatar_url?: string | null
          company?: string | null
          created_at?: string
          email?: string
          id?: string
          last_seen_at?: string | null
          name?: string
          phone?: string | null
          updated_at?: string
          user_id?: string | null
          website?: string | null
        }
        Relationships: []
      }
      portfolio: {
        Row: {
          category: string
          created_at: string
          description: string
          featured: boolean
          id: string
          image_url: string | null
          link_url: string | null
          published: boolean
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description?: string
          featured?: boolean
          id?: string
          image_url?: string | null
          link_url?: string | null
          published?: boolean
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          featured?: boolean
          id?: string
          image_url?: string | null
          link_url?: string | null
          published?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      pricing_addons: {
        Row: {
          billing_frequency: string
          compatible_service_slugs: NonNullable<Json>
          description: string
          id: string
          is_active: boolean
          name: string
          pkr_currency: string
          pkr_delivery_cost: number
          pkr_price: number
          slug: string
          sort_order: number
          unit_label: string
          updated_at: string
          usdt_currency: string
          usdt_delivery_cost: number
          usdt_price: number
        }
        ComputedFields: never
        Insert: {
          billing_frequency: string
          compatible_service_slugs?: NonNullable<Json>
          description?: string
          id: string
          is_active?: boolean
          name: string
          pkr_currency?: string
          pkr_delivery_cost?: number
          pkr_price?: number
          slug: string
          sort_order?: number
          unit_label?: string
          updated_at?: string
          usdt_currency?: string
          usdt_delivery_cost?: number
          usdt_price?: number
        }
        Update: {
          billing_frequency?: string
          compatible_service_slugs?: NonNullable<Json>
          description?: string
          id?: string
          is_active?: boolean
          name?: string
          pkr_currency?: string
          pkr_delivery_cost?: number
          pkr_price?: number
          slug?: string
          sort_order?: number
          unit_label?: string
          updated_at?: string
          usdt_currency?: string
          usdt_delivery_cost?: number
          usdt_price?: number
        }
        Relationships: []
      }
      pricing_categories: {
        Row: {
          created_at: string
          description: string
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      pricing_competitor_records: {
        Row: {
          billing_type: string
          competitor_name: string
          country: string
          created_at: string
          currency: string
          id: string
          included_features: string
          last_verified_at: string
          market: string
          price_classification: string
          published_price: number | null
          published_price_max: number | null
          research_notes: string
          researched_at: string
          service_label: string
          service_slug: string
          source_url: string
          updated_at: string
          website_url: string
        }
        ComputedFields: never
        Insert: {
          billing_type: string
          competitor_name: string
          country: string
          created_at?: string
          currency: string
          id: string
          included_features?: string
          last_verified_at: string
          market: string
          price_classification: string
          published_price?: number | null
          published_price_max?: number | null
          research_notes?: string
          researched_at: string
          service_label: string
          service_slug: string
          source_url: string
          updated_at?: string
          website_url: string
        }
        Update: {
          billing_type?: string
          competitor_name?: string
          country?: string
          created_at?: string
          currency?: string
          id?: string
          included_features?: string
          last_verified_at?: string
          market?: string
          price_classification?: string
          published_price?: number | null
          published_price_max?: number | null
          research_notes?: string
          researched_at?: string
          service_label?: string
          service_slug?: string
          source_url?: string
          updated_at?: string
          website_url?: string
        }
        Relationships: []
      }
      pricing_custom_quotes: {
        Row: {
          admin_line_items: NonNullable<Json>
          admin_milestones: NonNullable<Json>
          admin_notes: string
          admin_quote_total: number | null
          admin_valid_until: string | null
          budget_range: string
          company: string
          country_code: string
          created_at: string
          currency: string
          email: string
          estimated_subtotal: number | null
          id: string
          name: string
          package_id: string
          phone: string
          project_details: string
          selected_addon_ids: NonNullable<Json>
          service_slug: string
          status: string
          timeline: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_line_items?: NonNullable<Json>
          admin_milestones?: NonNullable<Json>
          admin_notes?: string
          admin_quote_total?: number | null
          admin_valid_until?: string | null
          budget_range?: string
          company?: string
          country_code?: string
          created_at?: string
          currency: string
          email: string
          estimated_subtotal?: number | null
          id: string
          name: string
          package_id?: string
          phone?: string
          project_details?: string
          selected_addon_ids?: NonNullable<Json>
          service_slug?: string
          status?: string
          timeline?: string
          updated_at?: string
        }
        Update: {
          admin_line_items?: NonNullable<Json>
          admin_milestones?: NonNullable<Json>
          admin_notes?: string
          admin_quote_total?: number | null
          admin_valid_until?: string | null
          budget_range?: string
          company?: string
          country_code?: string
          created_at?: string
          currency?: string
          email?: string
          estimated_subtotal?: number | null
          id?: string
          name?: string
          package_id?: string
          phone?: string
          project_details?: string
          selected_addon_ids?: NonNullable<Json>
          service_slug?: string
          status?: string
          timeline?: string
          updated_at?: string
        }
        Relationships: []
      }
      pricing_discounts: {
        Row: {
          code: string | null
          created_at: string
          description: string
          discount_type: string
          id: string
          is_active: boolean
          name: string
          scope: string
          target_ids: NonNullable<Json>
          valid_from: string | null
          valid_until: string | null
          value_pkr: number
          value_usdt: number
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string
          description?: string
          discount_type: string
          id: string
          is_active?: boolean
          name: string
          scope: string
          target_ids?: NonNullable<Json>
          valid_from?: string | null
          valid_until?: string | null
          value_pkr?: number
          value_usdt?: number
        }
        Update: {
          code?: string | null
          created_at?: string
          description?: string
          discount_type?: string
          id?: string
          is_active?: boolean
          name?: string
          scope?: string
          target_ids?: NonNullable<Json>
          valid_from?: string | null
          valid_until?: string | null
          value_pkr?: number
          value_usdt?: number
        }
        Relationships: []
      }
      pricing_geo_stats: {
        Row: {
          country_code: string
          currency_served: string
          stat_date: string
          visit_count: number
        }
        ComputedFields: never
        Insert: {
          country_code: string
          currency_served: string
          stat_date?: string
          visit_count?: number
        }
        Update: {
          country_code?: string
          currency_served?: string
          stat_date?: string
          visit_count?: number
        }
        Relationships: []
      }
      pricing_geolocation_settings: {
        Row: {
          allow_admin_test_override: boolean
          auto_detect_enabled: boolean
          fallback_currency: string
          fallback_notice: string
          id: string
          internal_fx_rate_pkr_per_usdt: number | null
          internal_fx_source: string
          internal_fx_updated_at: string | null
          international_currency: string
          pakistan_country_code: string
          pakistan_currency: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_admin_test_override?: boolean
          auto_detect_enabled?: boolean
          fallback_currency?: string
          fallback_notice?: string
          id?: string
          internal_fx_rate_pkr_per_usdt?: number | null
          internal_fx_source?: string
          internal_fx_updated_at?: string | null
          international_currency?: string
          pakistan_country_code?: string
          pakistan_currency?: string
          updated_at?: string
        }
        Update: {
          allow_admin_test_override?: boolean
          auto_detect_enabled?: boolean
          fallback_currency?: string
          fallback_notice?: string
          id?: string
          internal_fx_rate_pkr_per_usdt?: number | null
          internal_fx_source?: string
          internal_fx_updated_at?: string | null
          international_currency?: string
          pakistan_country_code?: string
          pakistan_currency?: string
          updated_at?: string
        }
        Relationships: []
      }
      pricing_history: {
        Row: {
          approved_by: string
          created_at: string
          currency: string | null
          entity_id: string
          entity_name: string
          entity_type: string
          id: string
          new_value: Json | null
          previous_value: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          approved_by?: string
          created_at?: string
          currency?: string | null
          entity_id: string
          entity_name: string
          entity_type: string
          id: string
          new_value?: Json | null
          previous_value?: Json | null
          reason?: string
        }
        Update: {
          approved_by?: string
          created_at?: string
          currency?: string | null
          entity_id?: string
          entity_name?: string
          entity_type?: string
          id?: string
          new_value?: Json | null
          previous_value?: Json | null
          reason?: string
        }
        Relationships: []
      }
      pricing_packages: {
        Row: {
          billing_frequency: string
          delivery_timeline: string
          description: string
          duration_label: string
          excluded_features: NonNullable<Json>
          faqs: NonNullable<Json>
          id: string
          ideal_customer: string
          included_features: NonNullable<Json>
          included_service_labels: NonNullable<Json>
          included_tier_ids: NonNullable<Json>
          is_active: boolean
          is_custom_quote: boolean
          is_popular: boolean
          monthly_limits: NonNullable<Json>
          name: string
          pkr_currency: string
          pkr_delivery_cost: number
          pkr_original_reference_price: number | null
          pkr_price: number
          slug: string
          sort_order: number
          support_period: string
          tagline: string
          tier_level: string
          updated_at: string
          usdt_currency: string
          usdt_delivery_cost: number
          usdt_original_reference_price: number | null
          usdt_price: number
        }
        ComputedFields: never
        Insert: {
          billing_frequency: string
          delivery_timeline?: string
          description?: string
          duration_label?: string
          excluded_features?: NonNullable<Json>
          faqs?: NonNullable<Json>
          id: string
          ideal_customer?: string
          included_features?: NonNullable<Json>
          included_service_labels?: NonNullable<Json>
          included_tier_ids?: NonNullable<Json>
          is_active?: boolean
          is_custom_quote?: boolean
          is_popular?: boolean
          monthly_limits?: NonNullable<Json>
          name: string
          pkr_currency?: string
          pkr_delivery_cost?: number
          pkr_original_reference_price?: number | null
          pkr_price?: number
          slug: string
          sort_order?: number
          support_period?: string
          tagline?: string
          tier_level: string
          updated_at?: string
          usdt_currency?: string
          usdt_delivery_cost?: number
          usdt_original_reference_price?: number | null
          usdt_price?: number
        }
        Update: {
          billing_frequency?: string
          delivery_timeline?: string
          description?: string
          duration_label?: string
          excluded_features?: NonNullable<Json>
          faqs?: NonNullable<Json>
          id?: string
          ideal_customer?: string
          included_features?: NonNullable<Json>
          included_service_labels?: NonNullable<Json>
          included_tier_ids?: NonNullable<Json>
          is_active?: boolean
          is_custom_quote?: boolean
          is_popular?: boolean
          monthly_limits?: NonNullable<Json>
          name?: string
          pkr_currency?: string
          pkr_delivery_cost?: number
          pkr_original_reference_price?: number | null
          pkr_price?: number
          slug?: string
          sort_order?: number
          support_period?: string
          tagline?: string
          tier_level?: string
          updated_at?: string
          usdt_currency?: string
          usdt_delivery_cost?: number
          usdt_original_reference_price?: number | null
          usdt_price?: number
        }
        Relationships: []
      }
      pricing_plans: {
        Row: {
          created_at: string
          cta_label: string | null
          cta_url: string | null
          description: string | null
          featured: boolean
          features: string[]
          id: string
          name: string
          price: string
          price_period: string | null
          published: boolean
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          description?: string | null
          featured?: boolean
          features?: string[]
          id?: string
          name: string
          price?: string
          price_period?: string | null
          published?: boolean
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          description?: string | null
          featured?: boolean
          features?: string[]
          id?: string
          name?: string
          price?: string
          price_period?: string | null
          published?: boolean
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      pricing_service_tiers: {
        Row: {
          approval_notes: string
          billing_frequency: string
          deliverables: NonNullable<Json>
          delivery_timeline: string
          description: string
          features: NonNullable<Json>
          id: string
          is_active: boolean
          is_custom_quote: boolean
          is_popular: boolean
          is_starting_price: boolean
          name: string
          pkr_benchmark_price: number
          pkr_currency: string
          pkr_delivery_cost: number
          pkr_min_price: number
          pkr_original_price: number | null
          pkr_overhead_cost: number
          pkr_payment_fee_pct: number
          pkr_price: number
          price_visible: boolean
          requires_approval: boolean
          service_id: string
          show_original_price: boolean
          sort_order: number
          tier_level: string
          updated_at: string
          usdt_benchmark_price: number
          usdt_currency: string
          usdt_delivery_cost: number
          usdt_min_price: number
          usdt_original_price: number | null
          usdt_overhead_cost: number
          usdt_payment_fee_pct: number
          usdt_price: number
        }
        ComputedFields: never
        Insert: {
          approval_notes?: string
          billing_frequency: string
          deliverables?: NonNullable<Json>
          delivery_timeline?: string
          description?: string
          features?: NonNullable<Json>
          id: string
          is_active?: boolean
          is_custom_quote?: boolean
          is_popular?: boolean
          is_starting_price?: boolean
          name: string
          pkr_benchmark_price?: number
          pkr_currency?: string
          pkr_delivery_cost?: number
          pkr_min_price?: number
          pkr_original_price?: number | null
          pkr_overhead_cost?: number
          pkr_payment_fee_pct?: number
          pkr_price?: number
          price_visible?: boolean
          requires_approval?: boolean
          service_id: string
          show_original_price?: boolean
          sort_order?: number
          tier_level: string
          updated_at?: string
          usdt_benchmark_price?: number
          usdt_currency?: string
          usdt_delivery_cost?: number
          usdt_min_price?: number
          usdt_original_price?: number | null
          usdt_overhead_cost?: number
          usdt_payment_fee_pct?: number
          usdt_price?: number
        }
        Update: {
          approval_notes?: string
          billing_frequency?: string
          deliverables?: NonNullable<Json>
          delivery_timeline?: string
          description?: string
          features?: NonNullable<Json>
          id?: string
          is_active?: boolean
          is_custom_quote?: boolean
          is_popular?: boolean
          is_starting_price?: boolean
          name?: string
          pkr_benchmark_price?: number
          pkr_currency?: string
          pkr_delivery_cost?: number
          pkr_min_price?: number
          pkr_original_price?: number | null
          pkr_overhead_cost?: number
          pkr_payment_fee_pct?: number
          pkr_price?: number
          price_visible?: boolean
          requires_approval?: boolean
          service_id?: string
          show_original_price?: boolean
          sort_order?: number
          tier_level?: string
          updated_at?: string
          usdt_benchmark_price?: number
          usdt_currency?: string
          usdt_delivery_cost?: number
          usdt_min_price?: number
          usdt_original_price?: number | null
          usdt_overhead_cost?: number
          usdt_payment_fee_pct?: number
          usdt_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "pricing_service_tiers_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "pricing_services"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_services: {
        Row: {
          benefits: NonNullable<Json>
          billing_model: string
          category_id: string | null
          created_at: string
          deliverables: NonNullable<Json>
          description: string
          faqs: NonNullable<Json>
          headline: string
          id: string
          image_url: string
          is_active: boolean
          is_featured: boolean
          related_service_slugs: NonNullable<Json>
          seo_description: string
          seo_title: string
          slug: string
          sort_order: number
          target_audience: string
          tech_requirements: NonNullable<Json>
          title: string
          turnaround: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          benefits?: NonNullable<Json>
          billing_model: string
          category_id?: string | null
          created_at?: string
          deliverables?: NonNullable<Json>
          description?: string
          faqs?: NonNullable<Json>
          headline?: string
          id: string
          image_url?: string
          is_active?: boolean
          is_featured?: boolean
          related_service_slugs?: NonNullable<Json>
          seo_description?: string
          seo_title?: string
          slug: string
          sort_order?: number
          target_audience?: string
          tech_requirements?: NonNullable<Json>
          title: string
          turnaround?: string
          updated_at?: string
        }
        Update: {
          benefits?: NonNullable<Json>
          billing_model?: string
          category_id?: string | null
          created_at?: string
          deliverables?: NonNullable<Json>
          description?: string
          faqs?: NonNullable<Json>
          headline?: string
          id?: string
          image_url?: string
          is_active?: boolean
          is_featured?: boolean
          related_service_slugs?: NonNullable<Json>
          seo_description?: string
          seo_title?: string
          slug?: string
          sort_order?: number
          target_audience?: string
          tech_requirements?: NonNullable<Json>
          title?: string
          turnaround?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pricing_services_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "pricing_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      process_steps: {
        Row: {
          created_at: string
          description: string | null
          id: string
          published: boolean
          sort_order: number
          step_number: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          published?: boolean
          sort_order?: number
          step_number?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          published?: boolean
          sort_order?: number
          step_number?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      project_assignments: {
        Row: {
          created_at: string
          department_slug: string | null
          id: string
          project_id: string
          role_on_project: string | null
          staff_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          department_slug?: string | null
          id?: string
          project_id: string
          role_on_project?: string | null
          staff_id: string
        }
        Update: {
          created_at?: string
          department_slug?: string | null
          id?: string
          project_id?: string
          role_on_project?: string | null
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_assignments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_assignments_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      project_files: {
        Row: {
          approval_status: string | null
          category: string
          created_at: string
          description: string | null
          file_size: number | null
          file_type: string | null
          id: string
          is_final: boolean
          name: string
          project_id: string
          updated_at: string
          uploaded_by: string | null
          url: string
          version: string | null
        }
        ComputedFields: never
        Insert: {
          approval_status?: string | null
          category?: string
          created_at?: string
          description?: string | null
          file_size?: number | null
          file_type?: string | null
          id?: string
          is_final?: boolean
          name: string
          project_id: string
          updated_at?: string
          uploaded_by?: string | null
          url: string
          version?: string | null
        }
        Update: {
          approval_status?: string | null
          category?: string
          created_at?: string
          description?: string | null
          file_size?: number | null
          file_type?: string | null
          id?: string
          is_final?: boolean
          name?: string
          project_id?: string
          updated_at?: string
          uploaded_by?: string | null
          url?: string
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_files_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_milestones: {
        Row: {
          completed_at: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          progress: number
          project_id: string
          sort_order: number
          start_date: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          progress?: number
          project_id: string
          sort_order?: number
          start_date?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          progress?: number
          project_id?: string
          sort_order?: number
          start_date?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_timeline_events: {
        Row: {
          actor_kind: string
          actor_name: string | null
          created_at: string
          description: string | null
          happened_at: string
          id: string
          kind: string
          meta: NonNullable<Json>
          project_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          actor_kind?: string
          actor_name?: string | null
          created_at?: string
          description?: string | null
          happened_at?: string
          id?: string
          kind?: string
          meta?: NonNullable<Json>
          project_id: string
          title: string
        }
        Update: {
          actor_kind?: string
          actor_name?: string | null
          created_at?: string
          description?: string | null
          happened_at?: string
          id?: string
          kind?: string
          meta?: NonNullable<Json>
          project_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_timeline_events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_updates: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          progress_pct: number | null
          project_id: string
          published: boolean
          published_by: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          kind?: string
          progress_pct?: number | null
          project_id: string
          published?: boolean
          published_by?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          progress_pct?: number | null
          project_id?: string
          published?: boolean
          published_by?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_updates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          budget: number | null
          budget_usd: number
          client_id: string | null
          created_at: string
          current_phase: string | null
          description: string | null
          due_date: string | null
          health: string
          health_note: string | null
          id: string
          live_url: string | null
          progress: number
          repo_url: string | null
          service: string | null
          staging_url: string | null
          start_date: string | null
          status: string
          summary: string | null
          tech_stack: string[] | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          budget?: number | null
          budget_usd?: number
          client_id?: string | null
          created_at?: string
          current_phase?: string | null
          description?: string | null
          due_date?: string | null
          health?: string
          health_note?: string | null
          id?: string
          live_url?: string | null
          progress?: number
          repo_url?: string | null
          service?: string | null
          staging_url?: string | null
          start_date?: string | null
          status?: string
          summary?: string | null
          tech_stack?: string[] | null
          title: string
          updated_at?: string
        }
        Update: {
          budget?: number | null
          budget_usd?: number
          client_id?: string | null
          created_at?: string
          current_phase?: string | null
          description?: string | null
          due_date?: string | null
          health?: string
          health_note?: string | null
          id?: string
          live_url?: string | null
          progress?: number
          repo_url?: string | null
          service?: string | null
          staging_url?: string | null
          start_date?: string | null
          status?: string
          summary?: string | null
          tech_stack?: string[] | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "portal_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      proposals: {
        Row: {
          accepted_at: string | null
          client_email: string | null
          client_id: string | null
          client_name: string
          created_at: string
          currency: string
          discount: number
          id: string
          items: NonNullable<Json>
          lead_id: string | null
          notes: string | null
          share_token: string
          status: string
          subtotal: number
          title: string
          total: number
          updated_at: string
          valid_until: string | null
          viewed_at: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          client_email?: string | null
          client_id?: string | null
          client_name: string
          created_at?: string
          currency?: string
          discount?: number
          id?: string
          items?: NonNullable<Json>
          lead_id?: string | null
          notes?: string | null
          share_token?: string
          status?: string
          subtotal?: number
          title: string
          total?: number
          updated_at?: string
          valid_until?: string | null
          viewed_at?: string | null
        }
        Update: {
          accepted_at?: string | null
          client_email?: string | null
          client_id?: string | null
          client_name?: string
          created_at?: string
          currency?: string
          discount?: number
          id?: string
          items?: NonNullable<Json>
          lead_id?: string | null
          notes?: string | null
          share_token?: string
          status?: string
          subtotal?: number
          title?: string
          total?: number
          updated_at?: string
          valid_until?: string | null
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "proposals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "portal_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposals_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_requests: {
        Row: {
          budget: string | null
          company: string | null
          created_at: string
          email: string
          id: string
          is_read: boolean
          message: string | null
          name: string
          phone: string | null
          service: string | null
          status: string
          timeline: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          budget?: string | null
          company?: string | null
          created_at?: string
          email: string
          id?: string
          is_read?: boolean
          message?: string | null
          name: string
          phone?: string | null
          service?: string | null
          status?: string
          timeline?: string | null
          updated_at?: string
        }
        Update: {
          budget?: string | null
          company?: string | null
          created_at?: string
          email?: string
          id?: string
          is_read?: boolean
          message?: string | null
          name?: string
          phone?: string | null
          service?: string | null
          status?: string
          timeline?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      rank_history: {
        Row: {
          checked_at: string
          city: string | null
          country: string
          data_provider: string
          device: string
          id: string
          keyword: string
          keyword_id: string | null
          position: number | null
          previous_position: number | null
          ranking_url: string | null
          search_engine: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          city?: string | null
          country?: string
          data_provider: string
          device?: string
          id?: string
          keyword: string
          keyword_id?: string | null
          position?: number | null
          previous_position?: number | null
          ranking_url?: string | null
          search_engine?: string
        }
        Update: {
          checked_at?: string
          city?: string | null
          country?: string
          data_provider?: string
          device?: string
          id?: string
          keyword?: string
          keyword_id?: string | null
          position?: number | null
          previous_position?: number | null
          ranking_url?: string | null
          search_engine?: string
        }
        Relationships: [
          {
            foreignKeyName: "rank_history_keyword_id_fkey"
            columns: ["keyword_id"]
            isOneToOne: false
            referencedRelation: "seo_keywords"
            referencedColumns: ["id"]
          },
        ]
      }
      redirects: {
        Row: {
          created_at: string
          destination_url: string
          hit_count: number
          id: string
          is_active: boolean
          reason: string | null
          source_path: string
          status_code: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          destination_url: string
          hit_count?: number
          id?: string
          is_active?: boolean
          reason?: string | null
          source_path: string
          status_code?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          destination_url?: string
          hit_count?: number
          id?: string
          is_active?: boolean
          reason?: string | null
          source_path?: string
          status_code?: number
          updated_at?: string
        }
        Relationships: []
      }
      search_console_data: {
        Row: {
          avg_position: number | null
          clicks: number
          country: string | null
          ctr: number
          date_end: string
          date_start: string
          device: string | null
          id: string
          impressions: number
          page_url: string | null
          property_url: string
          query: string | null
          synced_at: string
        }
        ComputedFields: never
        Insert: {
          avg_position?: number | null
          clicks?: number
          country?: string | null
          ctr?: number
          date_end: string
          date_start: string
          device?: string | null
          id?: string
          impressions?: number
          page_url?: string | null
          property_url: string
          query?: string | null
          synced_at?: string
        }
        Update: {
          avg_position?: number | null
          clicks?: number
          country?: string | null
          ctr?: number
          date_end?: string
          date_start?: string
          device?: string | null
          id?: string
          impressions?: number
          page_url?: string | null
          property_url?: string
          query?: string | null
          synced_at?: string
        }
        Relationships: []
      }
      seo_audits: {
        Row: {
          created_at: string
          created_by: string | null
          critical_count: number
          health_score: number
          high_count: number
          id: string
          low_count: number
          medium_count: number
          run_type: string
          summary: NonNullable<Json>
          total_urls: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          critical_count?: number
          health_score: number
          high_count?: number
          id?: string
          low_count?: number
          medium_count?: number
          run_type?: string
          summary?: NonNullable<Json>
          total_urls?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          critical_count?: number
          health_score?: number
          high_count?: number
          id?: string
          low_count?: number
          medium_count?: number
          run_type?: string
          summary?: NonNullable<Json>
          total_urls?: number
        }
        Relationships: []
      }
      seo_issues: {
        Row: {
          affected_url: string
          audit_id: string | null
          detected_at: string
          explanation: string
          id: string
          issue_code: string
          recommended_fix: string
          resolved_at: string | null
          severity: string
          status: string
          suggested_implementation: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          affected_url: string
          audit_id?: string | null
          detected_at?: string
          explanation: string
          id?: string
          issue_code: string
          recommended_fix: string
          resolved_at?: string | null
          severity: string
          status?: string
          suggested_implementation?: string | null
          title: string
        }
        Update: {
          affected_url?: string
          audit_id?: string | null
          detected_at?: string
          explanation?: string
          id?: string
          issue_code?: string
          recommended_fix?: string
          resolved_at?: string | null
          severity?: string
          status?: string
          suggested_implementation?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "seo_issues_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: false
            referencedRelation: "seo_audits"
            referencedColumns: ["id"]
          },
        ]
      }
      seo_keywords: {
        Row: {
          created_at: string
          current_rank: number | null
          difficulty: number | null
          id: string
          keyword: string
          previous_rank: number | null
          project_id: string | null
          search_volume: number | null
          staff_id: string | null
          status: string
          target_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_rank?: number | null
          difficulty?: number | null
          id?: string
          keyword: string
          previous_rank?: number | null
          project_id?: string | null
          search_volume?: number | null
          staff_id?: string | null
          status?: string
          target_url?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_rank?: number | null
          difficulty?: number | null
          id?: string
          keyword?: string
          previous_rank?: number | null
          project_id?: string | null
          search_volume?: number | null
          staff_id?: string | null
          status?: string
          target_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "seo_keywords_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seo_keywords_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      seo_metadata: {
        Row: {
          author_name: string | null
          breadcrumbs_json: Json | null
          canonical_url: string | null
          content_language: string
          custom_schema_json: Json | null
          id: string
          last_content_update: string | null
          long_tail_keywords: string[]
          meta_description: string | null
          meta_robots: string
          nofollow: boolean
          noindex: boolean
          og_description: string | null
          og_image: string | null
          og_image_height: number | null
          og_image_width: number | null
          og_title: string | null
          page_type: string
          parent_path: string | null
          path: string
          primary_keyword: string | null
          search_intent: string | null
          secondary_keywords: string[]
          semantic_keywords: string[]
          seo_title: string | null
          short_tail_keywords: string[]
          twitter_card: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          breadcrumbs_json?: Json | null
          canonical_url?: string | null
          content_language?: string
          custom_schema_json?: Json | null
          id?: string
          last_content_update?: string | null
          long_tail_keywords?: string[]
          meta_description?: string | null
          meta_robots?: string
          nofollow?: boolean
          noindex?: boolean
          og_description?: string | null
          og_image?: string | null
          og_image_height?: number | null
          og_image_width?: number | null
          og_title?: string | null
          page_type?: string
          parent_path?: string | null
          path: string
          primary_keyword?: string | null
          search_intent?: string | null
          secondary_keywords?: string[]
          semantic_keywords?: string[]
          seo_title?: string | null
          short_tail_keywords?: string[]
          twitter_card?: string
          updated_at?: string
        }
        Update: {
          author_name?: string | null
          breadcrumbs_json?: Json | null
          canonical_url?: string | null
          content_language?: string
          custom_schema_json?: Json | null
          id?: string
          last_content_update?: string | null
          long_tail_keywords?: string[]
          meta_description?: string | null
          meta_robots?: string
          nofollow?: boolean
          noindex?: boolean
          og_description?: string | null
          og_image?: string | null
          og_image_height?: number | null
          og_image_width?: number | null
          og_title?: string | null
          page_type?: string
          parent_path?: string | null
          path?: string
          primary_keyword?: string | null
          search_intent?: string | null
          secondary_keywords?: string[]
          semantic_keywords?: string[]
          seo_title?: string | null
          short_tail_keywords?: string[]
          twitter_card?: string
          updated_at?: string
        }
        Relationships: []
      }
      seo_recommendations: {
        Row: {
          affected_url: string
          category: string
          created_at: string
          expected_benefit: string | null
          id: string
          priority: string
          rec_key: string
          recommended_action: string
          status: string
          suggested_implementation: string | null
          updated_at: string
          what_is_wrong: string
          why_it_matters: string
        }
        ComputedFields: never
        Insert: {
          affected_url: string
          category: string
          created_at?: string
          expected_benefit?: string | null
          id?: string
          priority: string
          rec_key: string
          recommended_action: string
          status?: string
          suggested_implementation?: string | null
          updated_at?: string
          what_is_wrong: string
          why_it_matters: string
        }
        Update: {
          affected_url?: string
          category?: string
          created_at?: string
          expected_benefit?: string | null
          id?: string
          priority?: string
          rec_key?: string
          recommended_action?: string
          status?: string
          suggested_implementation?: string | null
          updated_at?: string
          what_is_wrong?: string
          why_it_matters?: string
        }
        Relationships: []
      }
      services: {
        Row: {
          banner_image: string | null
          created_at: string
          description: string
          faq: NonNullable<Json>
          featured: boolean
          features: string[]
          gradient: string
          hero_eyebrow: string | null
          hero_headline: string | null
          hero_image: string | null
          hero_media_type: string
          hero_media_url: string | null
          hero_stat_label: string | null
          hero_status: string | null
          hero_subheadline: string | null
          icon: string
          id: string
          long_description: string | null
          meta_description: string | null
          meta_keywords: string | null
          meta_title: string | null
          og_description: string | null
          og_image: string | null
          og_title: string | null
          pricing_tiers: NonNullable<Json>
          process: NonNullable<Json>
          published: boolean
          slug: string | null
          sort_order: number
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          banner_image?: string | null
          created_at?: string
          description: string
          faq?: NonNullable<Json>
          featured?: boolean
          features?: string[]
          gradient?: string
          hero_eyebrow?: string | null
          hero_headline?: string | null
          hero_image?: string | null
          hero_media_type?: string
          hero_media_url?: string | null
          hero_stat_label?: string | null
          hero_status?: string | null
          hero_subheadline?: string | null
          icon?: string
          id?: string
          long_description?: string | null
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          og_description?: string | null
          og_image?: string | null
          og_title?: string | null
          pricing_tiers?: NonNullable<Json>
          process?: NonNullable<Json>
          published?: boolean
          slug?: string | null
          sort_order?: number
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          banner_image?: string | null
          created_at?: string
          description?: string
          faq?: NonNullable<Json>
          featured?: boolean
          features?: string[]
          gradient?: string
          hero_eyebrow?: string | null
          hero_headline?: string | null
          hero_image?: string | null
          hero_media_type?: string
          hero_media_url?: string | null
          hero_stat_label?: string | null
          hero_status?: string | null
          hero_subheadline?: string | null
          icon?: string
          id?: string
          long_description?: string | null
          meta_description?: string | null
          meta_keywords?: string | null
          meta_title?: string | null
          og_description?: string | null
          og_image?: string | null
          og_title?: string | null
          pricing_tiers?: NonNullable<Json>
          process?: NonNullable<Json>
          published?: boolean
          slug?: string | null
          sort_order?: number
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_audits: {
        Row: {
          created_at: string
          email: string | null
          findings: Json | null
          id: string
          name: string | null
          score_overall: number | null
          scores: NonNullable<Json>
          sent_at: string | null
          status: string
          summary: string | null
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          findings?: Json | null
          id?: string
          name?: string | null
          score_overall?: number | null
          scores?: NonNullable<Json>
          sent_at?: string | null
          status?: string
          summary?: string | null
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          email?: string | null
          findings?: Json | null
          id?: string
          name?: string | null
          score_overall?: number | null
          scores?: NonNullable<Json>
          sent_at?: string | null
          status?: string
          summary?: string | null
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          announcement_enabled: boolean
          announcement_text: string
          brand_highlight: string
          brand_name: string
          custom_links: NonNullable<Json>
          email: string
          footer_tagline: string
          hero_brand_highlight: string
          hero_description: string
          hero_eyebrow: string
          hero_headline: string
          hero_primary_cta_label: string
          hero_primary_cta_url: string
          hero_secondary_cta_label: string
          hero_secondary_cta_url: string
          hero_typewriter_words: string[]
          id: string
          locations: string
          logo_url: string
          nav_cta_label: string
          nav_cta_url: string
          phone_primary: string
          phone_secondary: string
          social_links: NonNullable<Json>
          updated_at: string
          whatsapp_message: string
          whatsapp_number: string
        }
        ComputedFields: never
        Insert: {
          announcement_enabled?: boolean
          announcement_text?: string
          brand_highlight?: string
          brand_name?: string
          custom_links?: NonNullable<Json>
          email?: string
          footer_tagline?: string
          hero_brand_highlight?: string
          hero_description?: string
          hero_eyebrow?: string
          hero_headline?: string
          hero_primary_cta_label?: string
          hero_primary_cta_url?: string
          hero_secondary_cta_label?: string
          hero_secondary_cta_url?: string
          hero_typewriter_words?: string[]
          id: string
          locations?: string
          logo_url?: string
          nav_cta_label?: string
          nav_cta_url?: string
          phone_primary?: string
          phone_secondary?: string
          social_links?: NonNullable<Json>
          updated_at?: string
          whatsapp_message?: string
          whatsapp_number?: string
        }
        Update: {
          announcement_enabled?: boolean
          announcement_text?: string
          brand_highlight?: string
          brand_name?: string
          custom_links?: NonNullable<Json>
          email?: string
          footer_tagline?: string
          hero_brand_highlight?: string
          hero_description?: string
          hero_eyebrow?: string
          hero_headline?: string
          hero_primary_cta_label?: string
          hero_primary_cta_url?: string
          hero_secondary_cta_label?: string
          hero_secondary_cta_url?: string
          hero_typewriter_words?: string[]
          id?: string
          locations?: string
          logo_url?: string
          nav_cta_label?: string
          nav_cta_url?: string
          phone_primary?: string
          phone_secondary?: string
          social_links?: NonNullable<Json>
          updated_at?: string
          whatsapp_message?: string
          whatsapp_number?: string
        }
        Relationships: []
      }
      sitemap_records: {
        Row: {
          changefreq: string | null
          id: string
          include_in_sitemap: boolean
          last_modified: string | null
          page_type: string
          priority: number | null
          url: string
          validation_status: string
        }
        ComputedFields: never
        Insert: {
          changefreq?: string | null
          id?: string
          include_in_sitemap?: boolean
          last_modified?: string | null
          page_type: string
          priority?: number | null
          url: string
          validation_status?: string
        }
        Update: {
          changefreq?: string | null
          id?: string
          include_in_sitemap?: boolean
          last_modified?: string | null
          page_type?: string
          priority?: number | null
          url?: string
          validation_status?: string
        }
        Relationships: []
      }
      smm_campaigns: {
        Row: {
          budget_usd: number
          created_at: string
          end_date: string | null
          id: string
          name: string
          notes: string | null
          platform: string
          project_id: string | null
          staff_id: string | null
          start_date: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          budget_usd?: number
          created_at?: string
          end_date?: string | null
          id?: string
          name: string
          notes?: string | null
          platform?: string
          project_id?: string | null
          staff_id?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          budget_usd?: number
          created_at?: string
          end_date?: string | null
          id?: string
          name?: string
          notes?: string | null
          platform?: string
          project_id?: string | null
          staff_id?: string | null
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "smm_campaigns_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "smm_campaigns_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      smm_posts: {
        Row: {
          approval_status: string
          campaign_id: string | null
          caption: string | null
          created_at: string
          id: string
          media_url: string | null
          platform: string
          project_id: string | null
          scheduled_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approval_status?: string
          campaign_id?: string | null
          caption?: string | null
          created_at?: string
          id?: string
          media_url?: string | null
          platform?: string
          project_id?: string | null
          scheduled_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          approval_status?: string
          campaign_id?: string | null
          caption?: string | null
          created_at?: string
          id?: string
          media_url?: string | null
          platform?: string
          project_id?: string | null
          scheduled_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "smm_posts_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "smm_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "smm_posts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_activities: {
        Row: {
          action: string
          actor: string
          created_at: string
          description: string | null
          id: string
          staff_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string
          created_at?: string
          description?: string | null
          id?: string
          staff_id: string
        }
        Update: {
          action?: string
          actor?: string
          created_at?: string
          description?: string | null
          id?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_activities_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_documents: {
        Row: {
          created_at: string
          description: string | null
          file_type: string | null
          id: string
          name: string
          staff_id: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          file_type?: string | null
          id?: string
          name: string
          staff_id: string
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          description?: string | null
          file_type?: string | null
          id?: string
          name?: string
          staff_id?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_documents_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_members: {
        Row: {
          active: boolean
          am_id: string | null
          avatar_url: string | null
          bio: string | null
          created_at: string
          department: string | null
          department_slug: string | null
          email: string
          github_url: string | null
          id: string
          job_title: string | null
          last_seen_at: string | null
          linkedin_url: string | null
          modules: string[]
          name: string
          phone: string | null
          role: string
          team_member_id: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          am_id?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          department?: string | null
          department_slug?: string | null
          email: string
          github_url?: string | null
          id?: string
          job_title?: string | null
          last_seen_at?: string | null
          linkedin_url?: string | null
          modules?: string[]
          name: string
          phone?: string | null
          role?: string
          team_member_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          am_id?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          department?: string | null
          department_slug?: string | null
          email?: string
          github_url?: string | null
          id?: string
          job_title?: string | null
          last_seen_at?: string | null
          linkedin_url?: string | null
          modules?: string[]
          name?: string
          phone?: string | null
          role?: string
          team_member_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_members_team_member_id_fkey"
            columns: ["team_member_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          important: boolean
          is_read: boolean
          sender: string
          staff_id: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          important?: boolean
          is_read?: boolean
          sender?: string
          staff_id: string
          subject: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          important?: boolean
          is_read?: boolean
          sender?: string
          staff_id?: string
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_messages_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          is_read: boolean
          kind: string
          link: string | null
          staff_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          kind?: string
          link?: string | null
          staff_id: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          kind?: string
          link?: string | null
          staff_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_notifications_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_tasks: {
        Row: {
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          priority: string
          progress: number
          project_id: string | null
          staff_id: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          progress?: number
          project_id?: string | null
          staff_id: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          progress?: number
          project_id?: string | null
          staff_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_tasks_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      stats: {
        Row: {
          created_at: string
          id: string
          label: string
          published: boolean
          sort_order: number
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          published?: boolean
          sort_order?: number
          updated_at?: string
          value: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          published?: boolean
          sort_order?: number
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      support_replies: {
        Row: {
          attachment_url: string | null
          body: string
          created_at: string
          id: string
          sender_id: string | null
          sender_kind: string
          sender_name: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_url?: string | null
          body: string
          created_at?: string
          id?: string
          sender_id?: string | null
          sender_kind?: string
          sender_name: string
          ticket_id: string
        }
        Update: {
          attachment_url?: string | null
          body?: string
          created_at?: string
          id?: string
          sender_id?: string | null
          sender_kind?: string
          sender_name?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_replies_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      support_requests: {
        Row: {
          client_id: string
          client_rating: number | null
          created_at: string
          id: string
          message: string
          priority: string
          reply: string | null
          resolved_at: string | null
          status: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          client_rating?: number | null
          created_at?: string
          id?: string
          message: string
          priority?: string
          reply?: string | null
          resolved_at?: string | null
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          client_rating?: number | null
          created_at?: string
          id?: string
          message?: string
          priority?: string
          reply?: string | null
          resolved_at?: string | null
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "portal_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          achievements: string[]
          bio: string
          created_at: string
          department: string | null
          email: string | null
          experience: string | null
          expertise: string[]
          id: string
          is_director: boolean
          linkedin_url: string | null
          location: string | null
          long_bio: string | null
          name: string
          personal_message: string | null
          phone: string | null
          photo_url: string | null
          published: boolean
          role_title: string
          slug: string | null
          sort_order: number
          twitter_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          achievements?: string[]
          bio?: string
          created_at?: string
          department?: string | null
          email?: string | null
          experience?: string | null
          expertise?: string[]
          id?: string
          is_director?: boolean
          linkedin_url?: string | null
          location?: string | null
          long_bio?: string | null
          name: string
          personal_message?: string | null
          phone?: string | null
          photo_url?: string | null
          published?: boolean
          role_title?: string
          slug?: string | null
          sort_order?: number
          twitter_url?: string | null
          updated_at?: string
        }
        Update: {
          achievements?: string[]
          bio?: string
          created_at?: string
          department?: string | null
          email?: string | null
          experience?: string | null
          expertise?: string[]
          id?: string
          is_director?: boolean
          linkedin_url?: string | null
          location?: string | null
          long_bio?: string | null
          name?: string
          personal_message?: string | null
          phone?: string | null
          photo_url?: string | null
          published?: boolean
          role_title?: string
          slug?: string | null
          sort_order?: number
          twitter_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      testimonials: {
        Row: {
          avatar_url: string | null
          created_at: string
          id: string
          name: string
          published: boolean
          quote: string
          role_title: string
          sort_order: number
          stars: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          id?: string
          name: string
          published?: boolean
          quote: string
          role_title?: string
          sort_order?: number
          stars?: number
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          id?: string
          name?: string
          published?: boolean
          quote?: string
          role_title?: string
          sort_order?: number
          stars?: number
          updated_at?: string
        }
        Relationships: []
      }
      tracking_pixels: {
        Row: {
          body_code: string | null
          created_at: string
          enabled: boolean
          head_code: string | null
          id: string
          label: string | null
          pixel_id: string | null
          provider: string
          sort_order: number
          updated_at: string
          verification_code: string | null
        }
        ComputedFields: never
        Insert: {
          body_code?: string | null
          created_at?: string
          enabled?: boolean
          head_code?: string | null
          id?: string
          label?: string | null
          pixel_id?: string | null
          provider: string
          sort_order?: number
          updated_at?: string
          verification_code?: string | null
        }
        Update: {
          body_code?: string | null
          created_at?: string
          enabled?: boolean
          head_code?: string | null
          id?: string
          label?: string | null
          pixel_id?: string | null
          provider?: string
          sort_order?: number
          updated_at?: string
          verification_code?: string | null
        }
        Relationships: []
      }
      user_presence: {
        Row: {
          last_seen_at: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          last_seen_at?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          last_seen_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_my_portal_client: {
        Args: Record<PropertyKey, never>
        Returns: {
          active: boolean
          address: string | null
          admin_notes: string | null
          am_id: string | null
          avatar_url: string | null
          company: string | null
          created_at: string
          email: string
          id: string
          last_seen_at: string | null
          name: string
          phone: string | null
          updated_at: string
          user_id: string | null
          website: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "portal_clients"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_post_views: { Args: { _post_id: string }; Returns: undefined }
      is_client_of_project: { Args: { _project: string }; Returns: boolean }
      is_conversation_member: { Args: { _conv: string }; Returns: boolean }
      is_my_client: { Args: { _client_id: string }; Returns: boolean }
      is_my_staff: { Args: { _staff_id: string }; Returns: boolean }
      is_staff_on_project: { Args: { _project: string }; Returns: boolean }
      my_assigned_projects: {
        Args: Record<PropertyKey, never>
        Returns: {
          assignment_id: string
          client_am_id: string
          client_avatar_url: string
          client_company: string
          client_email: string
          client_id: string
          client_name: string
          department_slug: string
          due_date: string
          live_url: string
          progress: number
          project_id: string
          repo_url: string
          role_on_project: string
          service: string
          staging_url: string
          start_date: string
          status: string
          summary: string
          title: string
        }[]
      }
      my_staff_id: { Args: Record<PropertyKey, never>; Returns: string }
      project_client: {
        Args: { _project: string }
        Returns: {
          am_id: string
          avatar_url: string
          company: string
          name: string
        }[]
      }
      project_team: {
        Args: { _project: string }
        Returns: {
          am_id: string
          avatar_url: string
          department: string
          job_title: string
          name: string
          role_on_project: string
        }[]
      }
      search_directory: {
        Args: { _q: string }
        Returns: {
          am_id: string
          department: string
          email: string
          kind: string
          name: string
          user_id: string
        }[]
      }
      unread_count: { Args: { _conv: string }; Returns: number }
    }
    Enums: {
      app_role: "admin" | "staff" | "client" | "manager"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "staff", "client", "manager"],
    },
  },
} as const
