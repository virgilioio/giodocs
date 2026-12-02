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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      allowed_domains: {
        Row: {
          domain: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          domain: string
          workspace_id: string
        }
        Update: {
          domain?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "allowed_domains_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          author_id: string
          block_id: string | null
          body: string
          created_at: string
          edited_at: string | null
          id: string
          page_id: string
          quote: string | null
          removed_at: string | null
          resolved_at: string | null
          resolved_by: string | null
          thread_id: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          block_id?: string | null
          body: string
          created_at?: string
          edited_at?: string | null
          id?: string
          page_id: string
          quote?: string | null
          removed_at?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          thread_id?: string | null
          workspace_id: string
        }
        Update: {
          author_id?: string
          block_id?: string | null
          body?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          page_id?: string
          quote?: string | null
          removed_at?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          thread_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_emoji: {
        Row: {
          created_at: string
          created_by: string | null
          description: string
          name: string
          path: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string
          name: string
          path: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string
          name?: string
          path?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "custom_emoji_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_emoji_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      date_reminders: {
        Row: {
          page_id: string
          prop_key: string
          remind: string | null
          remind_at: string | null
          sent_at: string | null
          tz: string
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          page_id: string
          prop_key: string
          remind?: string | null
          remind_at?: string | null
          sent_at?: string | null
          tz?: string
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          page_id?: string
          prop_key?: string
          remind?: string | null
          remind_at?: string | null
          sent_at?: string | null
          tz?: string
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "date_reminders_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      home_prefs: {
        Row: {
          emoji: string | null
          favorite_pages: string[]
          hidden: string[]
          nickname: string | null
          pinned_views: string[]
          start_page: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          emoji?: string | null
          favorite_pages?: string[]
          hidden?: string[]
          nickname?: string | null
          pinned_views?: string[]
          start_page?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          emoji?: string | null
          favorite_pages?: string[]
          hidden?: string[]
          nickname?: string | null
          pinned_views?: string[]
          start_page?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          actor_id: string | null
          block_id: string | null
          comment_id: string | null
          created_at: string
          excerpt: string
          id: string
          kind: string
          page_id: string
          read_at: string | null
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          block_id?: string | null
          comment_id?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          kind: string
          page_id: string
          read_at?: string | null
          user_id: string
          workspace_id: string
        }
        Update: {
          actor_id?: string | null
          block_id?: string | null
          comment_id?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          kind?: string
          page_id?: string
          read_at?: string | null
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      os_provision_log: {
        Row: {
          actor_email: string
          detail: string | null
          email: string
          id: string
          invite_id: string | null
          outcome: string
          received_at: string
          request_id: string
          role: Database["public"]["Enums"]["member_role"] | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          actor_email: string
          detail?: string | null
          email: string
          id?: string
          invite_id?: string | null
          outcome: string
          received_at?: string
          request_id: string
          role?: Database["public"]["Enums"]["member_role"] | null
          workspace_id: string
        }
        Update: {
          actor_email?: string
          detail?: string | null
          email?: string
          id?: string
          invite_id?: string | null
          outcome?: string
          received_at?: string
          request_id?: string
          role?: Database["public"]["Enums"]["member_role"] | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "os_provision_log_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      page_access: {
        Row: {
          capability: string
          created_at: string
          guest_email: string | null
          page_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          capability?: string
          created_at?: string
          guest_email?: string | null
          page_id: string
          user_id?: string | null
        }
        Update: {
          capability?: string
          created_at?: string
          guest_email?: string | null
          page_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "page_access_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_access_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      page_public_links: {
        Row: {
          created_at: string
          created_by: string
          include_children: boolean
          page_id: string
          revoked_at: string | null
          revoked_by: string | null
          token: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          include_children?: boolean
          page_id: string
          revoked_at?: string | null
          revoked_by?: string | null
          token: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          include_children?: boolean
          page_id?: string
          revoked_at?: string | null
          revoked_by?: string | null
          token?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_public_links_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      page_verifications: {
        Row: {
          id: string
          page_id: string
          verified_at: string
          verified_by: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          page_id: string
          verified_at?: string
          verified_by: string
        }
        Update: {
          id?: string
          page_id?: string
          verified_at?: string
          verified_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_verifications_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_verifications_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      page_versions: {
        Row: {
          blocks: NonNullable<Json>
          created_at: string
          edited_at: string | null
          edited_by: string | null
          icon: string | null
          id: string
          page_id: string
          props: NonNullable<Json>
          title: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          blocks: NonNullable<Json>
          created_at?: string
          edited_at?: string | null
          edited_by?: string | null
          icon?: string | null
          id?: string
          page_id: string
          props: NonNullable<Json>
          title: string
          workspace_id: string
        }
        Update: {
          blocks?: NonNullable<Json>
          created_at?: string
          edited_at?: string | null
          edited_by?: string | null
          icon?: string | null
          id?: string
          page_id?: string
          props?: NonNullable<Json>
          title?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_versions_edited_by_fkey"
            columns: ["edited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_versions_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_versions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      page_visits: {
        Row: {
          page_id: string
          user_id: string
          visited_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          page_id: string
          user_id: string
          visited_at?: string
          workspace_id: string
        }
        Update: {
          page_id?: string
          user_id?: string
          visited_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_visits_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_visits_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      pages: {
        Row: {
          access_type: string
          appearance: Json | null
          archived_at: string | null
          blocks: NonNullable<Json>
          cover: Json | null
          created_at: string
          created_by: string | null
          database_id: string | null
          deleted_at: string | null
          edited_at: string
          edited_by: string | null
          icon: string
          id: string
          is_database: boolean
          page_layout: Json | null
          parent_id: string | null
          position: number | null
          props: NonNullable<Json>
          row_number: number | null
          search_tsv: unknown
          task_config: Json | null
          template_at: string | null
          title: string
          verified_at: string
          verified_by: string | null
          workspace_id: string
          ws_role: string
          can_edit_page_row: boolean | null
        }
        ComputedFields: "can_edit_page_row"
        Insert: {
          access_type?: string
          appearance?: Json | null
          archived_at?: string | null
          blocks?: NonNullable<Json>
          cover?: Json | null
          created_at?: string
          created_by?: string | null
          database_id?: string | null
          deleted_at?: string | null
          edited_at?: string
          edited_by?: string | null
          icon?: string
          id?: string
          is_database?: boolean
          page_layout?: Json | null
          parent_id?: string | null
          position?: number | null
          props?: NonNullable<Json>
          row_number?: number | null
          search_tsv?: unknown
          task_config?: Json | null
          template_at?: string | null
          title?: string
          verified_at?: string
          verified_by?: string | null
          workspace_id: string
          ws_role?: string
        }
        Update: {
          access_type?: string
          appearance?: Json | null
          archived_at?: string | null
          blocks?: NonNullable<Json>
          cover?: Json | null
          created_at?: string
          created_by?: string | null
          database_id?: string | null
          deleted_at?: string | null
          edited_at?: string
          edited_by?: string | null
          icon?: string
          id?: string
          is_database?: boolean
          page_layout?: Json | null
          parent_id?: string | null
          position?: number | null
          props?: NonNullable<Json>
          row_number?: number | null
          search_tsv?: unknown
          task_config?: Json | null
          template_at?: string | null
          title?: string
          verified_at?: string
          verified_by?: string | null
          workspace_id?: string
          ws_role?: string
        }
        Relationships: [
          {
            foreignKeyName: "pages_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pages_database_id_fkey"
            columns: ["database_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pages_edited_by_fkey"
            columns: ["edited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pages_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pages_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pages_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_face: number
          avatar_ink: string
          avatar_skin: number
          avatar_tint: string
          created_at: string
          email: string
          full_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          avatar_face?: number
          avatar_ink?: string
          avatar_skin?: number
          avatar_tint?: string
          created_at?: string
          email: string
          full_name?: string
          id: string
        }
        Update: {
          avatar_face?: number
          avatar_ink?: string
          avatar_skin?: number
          avatar_tint?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
        }
        Relationships: []
      }
      property_defs: {
        Row: {
          archived_at: string | null
          config: NonNullable<Json>
          created_at: string
          created_by: string | null
          database_id: string
          description: string
          id: string
          is_system: boolean
          key: string
          label: string
          open_values: boolean
          options: NonNullable<Json>
          position: number
          type: Database["public"]["Enums"]["property_type"]
          workspace_id: string
          property_default_value: Json | null
        }
        ComputedFields: "property_default_value"
        Insert: {
          archived_at?: string | null
          config?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          database_id: string
          description?: string
          id?: string
          is_system?: boolean
          key: string
          label: string
          open_values?: boolean
          options?: NonNullable<Json>
          position?: number
          type: Database["public"]["Enums"]["property_type"]
          workspace_id: string
        }
        Update: {
          archived_at?: string | null
          config?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          database_id?: string
          description?: string
          id?: string
          is_system?: boolean
          key?: string
          label?: string
          open_values?: boolean
          options?: NonNullable<Json>
          position?: number
          type?: Database["public"]["Enums"]["property_type"]
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_defs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_defs_database_id_fkey"
            columns: ["database_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_defs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      property_type_changes: {
        Row: {
          changed_by: string
          created_at: string
          def_id: string
          id: string
          new_type: Database["public"]["Enums"]["property_type"]
          old_config: NonNullable<Json>
          old_open_values: boolean
          old_options: NonNullable<Json>
          old_type: Database["public"]["Enums"]["property_type"]
          old_values: NonNullable<Json>
          undone_at: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string
          created_at?: string
          def_id: string
          id?: string
          new_type: Database["public"]["Enums"]["property_type"]
          old_config?: NonNullable<Json>
          old_open_values?: boolean
          old_options?: NonNullable<Json>
          old_type: Database["public"]["Enums"]["property_type"]
          old_values?: NonNullable<Json>
          undone_at?: string | null
          workspace_id: string
        }
        Update: {
          changed_by?: string
          created_at?: string
          def_id?: string
          id?: string
          new_type?: Database["public"]["Enums"]["property_type"]
          old_config?: NonNullable<Json>
          old_open_values?: boolean
          old_options?: NonNullable<Json>
          old_type?: Database["public"]["Enums"]["property_type"]
          old_values?: NonNullable<Json>
          undone_at?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_type_changes_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      views: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          database_id: string
          filter: NonNullable<Json>
          group_by: string | null
          icon: string | null
          id: string
          layout: Database["public"]["Enums"]["view_layout"]
          name: string
          owner_id: string
          position: number
          scope: Database["public"]["Enums"]["view_scope"]
          sort: NonNullable<Json>
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          created_at?: string
          database_id: string
          filter?: NonNullable<Json>
          group_by?: string | null
          icon?: string | null
          id?: string
          layout?: Database["public"]["Enums"]["view_layout"]
          name: string
          owner_id: string
          position?: number
          scope?: Database["public"]["Enums"]["view_scope"]
          sort?: NonNullable<Json>
          workspace_id: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          database_id?: string
          filter?: NonNullable<Json>
          group_by?: string | null
          icon?: string | null
          id?: string
          layout?: Database["public"]["Enums"]["view_layout"]
          name?: string
          owner_id?: string
          position?: number
          scope?: Database["public"]["Enums"]["view_scope"]
          sort?: NonNullable<Json>
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "views_database_id_fkey"
            columns: ["database_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "views_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "views_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_invites: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          email: string
          email_error: string | null
          email_status: string
          expires_at: string
          id: string
          invited_at: string
          invited_by: string | null
          revoked_at: string | null
          role: Database["public"]["Enums"]["member_role"]
          token: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          email: string
          email_error?: string | null
          email_status?: string
          expires_at?: string
          id?: string
          invited_at?: string
          invited_by?: string | null
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["member_role"]
          token?: string
          workspace_id: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          email?: string
          email_error?: string | null
          email_status?: string
          expires_at?: string
          id?: string
          invited_at?: string
          invited_by?: string | null
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["member_role"]
          token?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_invites_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          created_at: string
          role: Database["public"]["Enums"]["member_role"]
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          role?: Database["public"]["Enums"]["member_role"]
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          role?: Database["public"]["Enums"]["member_role"]
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          created_at: string
          icon: string
          id: string
          members_managed_by_os: boolean
          name: string
          public_links: boolean
          slug: string
          stale_days: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          icon?: string
          id?: string
          members_managed_by_os?: boolean
          name: string
          public_links?: boolean
          slug: string
          stale_days?: number
        }
        Update: {
          created_at?: string
          icon?: string
          id?: string
          members_managed_by_os?: boolean
          name?: string
          public_links?: boolean
          slug?: string
          stale_days?: number
        }
        Relationships: []
      }
    }
    Views: {
      workspace_invites_public: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          email: string | null
          email_status: string | null
          expires_at: string | null
          id: string | null
          invited_at: string | null
          invited_by: string | null
          role: Database["public"]["Enums"]["member_role"] | null
          workspace_id: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          email?: string | null
          email_status?: string | null
          expires_at?: string | null
          id?: string | null
          invited_at?: string | null
          invited_by?: string | null
          role?: Database["public"]["Enums"]["member_role"] | null
          workspace_id?: string | null
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          email?: string | null
          email_status?: string | null
          expires_at?: string | null
          id?: string | null
          invited_at?: string | null
          invited_by?: string | null
          role?: Database["public"]["Enums"]["member_role"] | null
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workspace_invites_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_invites_state: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          email: string | null
          email_error: string | null
          email_status: string | null
          expires_at: string | null
          id: string | null
          invited_at: string | null
          invited_by: string | null
          role: Database["public"]["Enums"]["member_role"] | null
          state: string | null
          token: string | null
          workspace_id: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          email?: string | null
          email_error?: string | null
          email_status?: string | null
          expires_at?: string | null
          id?: string | null
          invited_at?: string | null
          invited_by?: string | null
          role?: Database["public"]["Enums"]["member_role"] | null
          state?: never
          token?: string | null
          workspace_id?: string | null
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          email?: string | null
          email_error?: string | null
          email_status?: string | null
          expires_at?: string | null
          id?: string | null
          invited_at?: string | null
          invited_by?: string | null
          role?: Database["public"]["Enums"]["member_role"] | null
          state?: never
          token?: string | null
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workspace_invites_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      accept_workspace_invite: { Args: { p_token: string }; Returns: string }
      add_comment: {
        Args: {
          p_block?: string
          p_body: string
          p_page: string
          p_quote?: string
          p_thread?: string
        }
        Returns: string
      }
      add_property_option: {
        Args: { p_def: string; p_label: string }
        Returns: string
      }
      block_mentions: {
        Args: { p_blocks: Json }
        Returns: {
          block_id: string
          body: string
          user_id: string
        }[]
      }
      block_search_text: { Args: { b: Json }; Returns: string }
      can_edit_page: { Args: { p_page: string }; Returns: boolean }
      can_edit_page_row: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["pages"]["Row"],
            Database["public"]["Tables"]["pages"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      can_manage_page_access: { Args: { p_page: string }; Returns: boolean }
      can_read_page: { Args: { p_page: string }; Returns: boolean }
      change_property_type: {
        Args: { p_def: string; p_type: string }
        Returns: Json
      }
      comment_thread_open: { Args: { p_thread: string }; Returns: boolean }
      create_workspace_invite: {
        Args: {
          p_email: string
          p_invited_by: string
          p_role: Database["public"]["Enums"]["member_role"]
          p_workspace: string
        }
        Returns: {
          accepted_at: string | null
          accepted_by: string | null
          email: string
          email_error: string | null
          email_status: string
          expires_at: string
          id: string
          invited_at: string
          invited_by: string | null
          revoked_at: string | null
          role: Database["public"]["Enums"]["member_role"]
          token: string
          workspace_id: string
        }
        SetofOptions: {
          from: "*"
          to: "workspace_invites"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      custom_emoji_usage: {
        Args: { p_workspace: string }
        Returns: {
          name: string
          pages: number
        }[]
      }
      database_is_public: { Args: { p_db: string }; Returns: boolean }
      delete_page: { Args: { p_page: string }; Returns: undefined }
      deliver_date_reminders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      domain_status: { Args: { p_email: string }; Returns: string }
      dup_view_json: { Args: { j: Json; m: Json }; Returns: Json }
      duplicate_database: { Args: { p_database: string }; Returns: string }
      duplicate_property: { Args: { p_def: string }; Returns: Json }
      edit_comment: {
        Args: { p_body: string; p_comment: string }
        Returns: undefined
      }
      fork_view: {
        Args: {
          p_filter: Json
          p_layout: Database["public"]["Enums"]["view_layout"]
          p_name: string
          p_sort: Json
          p_view: string
        }
        Returns: {
          config: NonNullable<Json>
          created_at: string
          database_id: string
          filter: NonNullable<Json>
          group_by: string | null
          icon: string | null
          id: string
          layout: Database["public"]["Enums"]["view_layout"]
          name: string
          owner_id: string
          position: number
          scope: Database["public"]["Enums"]["view_scope"]
          sort: NonNullable<Json>
          workspace_id: string
        }
        SetofOptions: {
          from: "*"
          to: "views"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_published_page: {
        Args: { p_page?: string; p_token: string }
        Returns: Json
      }
      invite_preview: {
        Args: { p_token: string }
        Returns: {
          invited_email: string
          inviter_name: string
          role: string
          state: string
          workspace_icon: string
          workspace_name: string
        }[]
      }
      invite_renew_request: { Args: { p_token: string }; Returns: Json }
      is_member: { Args: { p_ws: string }; Returns: boolean }
      is_owner: { Args: { p_ws: string }; Returns: boolean }
      leave_workspace: { Args: { p_workspace: string }; Returns: undefined }
      list_areas: {
        Args: { p_workspace: string }
        Returns: {
          area: string
          page_count: number
        }[]
      }
      list_public_pages: {
        Args: { p_ws: string }
        Returns: {
          created_at: string
          created_by: string
          icon: string
          include_children: boolean
          page_id: string
          title: string
          token: string
        }[]
      }
      list_trash: {
        Args: { p_query?: string }
        Returns: {
          access_type: string
          deleted_at: string
          excerpt: string
          icon: string
          id: string
          inside: number
          is_database: boolean
          parent_id: string
          parent_title: string
          title: string
          trashed_ancestors: string[]
        }[]
      }
      lock_option_def: {
        Args: { p_def: string }
        Returns: {
          archived_at: string | null
          config: NonNullable<Json>
          created_at: string
          created_by: string | null
          database_id: string
          description: string
          id: string
          is_system: boolean
          key: string
          label: string
          open_values: boolean
          options: NonNullable<Json>
          position: number
          type: Database["public"]["Enums"]["property_type"]
          workspace_id: string
        }
        SetofOptions: {
          from: "*"
          to: "property_defs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mention_excerpt: { Args: { p_text: string }; Returns: string }
      move_page: {
        Args: {
          p_before?: string
          p_page: string
          p_parent: string
          p_props?: Json
        }
        Returns: Json
      }
      move_property_option: {
        Args: { p_def: string; p_to: number; p_value: string }
        Returns: undefined
      }
      option_palette: { Args: { p_color: string }; Returns: Json }
      os_apply_grant: {
        Args: {
          p_actor_email: string
          p_email: string
          p_request_id: string
          p_role: string
        }
        Returns: Json
      }
      os_invite_action: {
        Args: { p_action: string; p_actor_email: string; p_email: string }
        Returns: Json
      }
      os_resend_invite: {
        Args: {
          p_actor_email: string
          p_email: string
          p_request_id: string
          p_role: string
        }
        Returns: Json
      }
      page_appearance_ok: { Args: { p: Json }; Returns: boolean }
      page_backlinks: {
        Args: { p_page: string }
        Returns: {
          edited_at: string
          icon: string
          id: string
          title: string
        }[]
      }
      page_block_tree: {
        Args: { p_blocks: Json }
        Returns: {
          anchor: string
          b: Json
          ord: number[]
        }[]
      }
      page_cover_ok: {
        Args: { p_cover: Json; p_page: string; p_workspace: string }
        Returns: boolean
      }
      page_images_gc: {
        Args: { p_page: string; p_paths: string[] }
        Returns: number
      }
      page_is_finished: { Args: { p_page: string }; Returns: boolean }
      page_is_published: { Args: { p_page: string }; Returns: boolean }
      page_props_search_parts: {
        Args: { p_db: string; p_props: Json }
        Returns: {
          key: string
          label: string
          words: string
        }[]
      }
      page_props_search_text: {
        Args: { p_db: string; p_props: Json }
        Returns: string
      }
      page_public_link_json: { Args: { p_page: string }; Returns: Json }
      page_search_body: { Args: { p_blocks: Json }; Returns: string }
      page_search_text: {
        Args: { p_blocks: Json; p_title: string }
        Returns: string
      }
      page_search_vector: {
        Args: { p_body: string; p_props: string; p_title: string }
        Returns: unknown
      }
      person_ids: { Args: { v: Json }; Returns: string[] }
      prop_value_from_words: {
        Args: {
          one_person: boolean
          opts: Json
          t: string
          words: string[]
          ws: string
        }
        Returns: Json
      }
      prop_value_words: {
        Args: {
          d: Omit<
            Database["public"]["Tables"]["property_defs"]["Row"],
            Database["public"]["Tables"]["property_defs"]["ComputedFields"]
          >
          v: Json
        }
        Returns: string[]
      }
      property_default_value: {
        Args: {
          d: Omit<
            Database["public"]["Tables"]["property_defs"]["Row"],
            Database["public"]["Tables"]["property_defs"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      public_database_json: {
        Args: {
          p_db: string
          p_mode: string
          p_rows_open: boolean
          p_views: boolean
        }
        Returns: Json
      }
      public_db_ok: {
        Args: { p_db: string; p_include: boolean; p_root: string }
        Returns: boolean
      }
      public_path_ok: {
        Args: { p_include: boolean; p_page: string; p_root: string }
        Returns: boolean
      }
      public_places: {
        Args: { p_db: string; p_parent: string }
        Returns: boolean
      }
      publish_view: {
        Args: { p_view: string }
        Returns: {
          config: NonNullable<Json>
          created_at: string
          database_id: string
          filter: NonNullable<Json>
          group_by: string | null
          icon: string | null
          id: string
          layout: Database["public"]["Enums"]["view_layout"]
          name: string
          owner_id: string
          position: number
          scope: Database["public"]["Enums"]["view_scope"]
          sort: NonNullable<Json>
          workspace_id: string
        }
        SetofOptions: {
          from: "*"
          to: "views"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      record_page_visit: { Args: { p_page: string }; Returns: undefined }
      reminder_time: {
        Args: { p_remind: string; p_tz: string; p_value: string }
        Returns: string
      }
      remove_property_option: {
        Args: { p_def: string; p_value: string }
        Returns: undefined
      }
      rename_custom_emoji: {
        Args: {
          p_desc: string
          p_new: string
          p_old: string
          p_path: string
          p_workspace: string
        }
        Returns: number
      }
      rename_property_option: {
        Args: { p_def: string; p_label: string; p_value: string }
        Returns: undefined
      }
      resolve_comment_thread: {
        Args: { p_resolved: boolean; p_thread: string }
        Returns: undefined
      }
      restore_page: { Args: { p_page: string }; Returns: undefined }
      restore_page_from_version: {
        Args: { p_version: string }
        Returns: string
      }
      restore_page_version: { Args: { p_version: string }; Returns: undefined }
      safe_uuid: { Args: { t: string }; Returns: string }
      search_clean: { Args: { p_text: string }; Returns: string }
      search_pages: {
        Args: { p_limit?: number; p_q: string; p_workspace: string }
        Returns: {
          icon: string
          id: string
          props: Json
          rank: number
          snippets: Json
          title: string
        }[]
      }
      search_prefix_patterns: { Args: { p_q: string }; Returns: string[] }
      search_tsquery: { Args: { p_q: string }; Returns: unknown }
      search_workspace: {
        Args: { p_limit?: number; p_q: string; p_workspace: string }
        Returns: {
          archived: boolean
          database_id: string
          edited_at: string
          icon: string
          id: string
          is_database: boolean
          parent_id: string
          rank: number
          snippets: Json
          template: boolean
          title: string
          title_hit: boolean
        }[]
      }
      set_comment_removed: {
        Args: { p_comment: string; p_removed: boolean }
        Returns: undefined
      }
      set_date_reminder: {
        Args: { p_key: string; p_page: string; p_remind: string; p_tz: string }
        Returns: string
      }
      set_page_access: {
        Args: {
          p_guests: Json
          p_page: string
          p_people: Json
          p_type: string
          p_ws_role: string
        }
        Returns: undefined
      }
      set_page_property: {
        Args: { p_key: string; p_page: string; p_value: Json }
        Returns: {
          access_type: string
          appearance: Json | null
          archived_at: string | null
          blocks: NonNullable<Json>
          cover: Json | null
          created_at: string
          created_by: string | null
          database_id: string | null
          deleted_at: string | null
          edited_at: string
          edited_by: string | null
          icon: string
          id: string
          is_database: boolean
          page_layout: Json | null
          parent_id: string | null
          position: number | null
          props: NonNullable<Json>
          row_number: number | null
          search_tsv: unknown
          task_config: Json | null
          template_at: string | null
          title: string
          verified_at: string
          verified_by: string | null
          workspace_id: string
          ws_role: string
        }
        SetofOptions: {
          from: "*"
          to: "pages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_page_public: {
        Args: {
          p_include_children?: boolean
          p_on: boolean
          p_page: string
          p_reset?: boolean
        }
        Returns: Json
      }
      set_property_option_color: {
        Args: { p_color: string; p_def: string; p_value: string }
        Returns: undefined
      }
      set_property_option_group: {
        Args: { p_def: string; p_group: string; p_value: string }
        Returns: undefined
      }
      set_workspace_public_links: {
        Args: { p_on: boolean; p_ws: string }
        Returns: boolean
      }
      text_mentions: { Args: { p_text: string }; Returns: string[] }
      undo_property_type_change: {
        Args: { p_change: string }
        Returns: undefined
      }
      user_can_read_page: {
        Args: { p_page: string; p_user: string }
        Returns: boolean
      }
      verify_page: {
        Args: { p_page: string }
        Returns: {
          access_type: string
          appearance: Json | null
          archived_at: string | null
          blocks: NonNullable<Json>
          cover: Json | null
          created_at: string
          created_by: string | null
          database_id: string | null
          deleted_at: string | null
          edited_at: string
          edited_by: string | null
          icon: string
          id: string
          is_database: boolean
          page_layout: Json | null
          parent_id: string | null
          position: number | null
          props: NonNullable<Json>
          row_number: number | null
          search_tsv: unknown
          task_config: Json | null
          template_at: string | null
          title: string
          verified_at: string
          verified_by: string | null
          workspace_id: string
          ws_role: string
        }
        SetofOptions: {
          from: "*"
          to: "pages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      workspace_publishes: { Args: { p_ws: string }; Returns: boolean }
    }
    Enums: {
      member_role: "owner" | "member"
      property_type:
        | "text"
        | "select"
        | "multi_select"
        | "person"
        | "date"
        | "number"
        | "checkbox"
        | "status"
        | "links"
        | "url"
        | "email"
        | "phone"
        | "relation"
        | "rollup"
        | "unique_id"
        | "files"
        | "formula"
      view_layout: "table" | "board" | "list" | "calendar"
      view_scope: "personal" | "team"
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
      member_role: ["owner", "member"],
      property_type: [
        "text",
        "select",
        "multi_select",
        "person",
        "date",
        "number",
        "checkbox",
        "status",
        "links",
        "url",
        "email",
        "phone",
        "relation",
        "rollup",
        "unique_id",
        "files",
        "formula",
      ],
      view_layout: ["table", "board", "list", "calendar"],
      view_scope: ["personal", "team"],
    },
  },
} as const
