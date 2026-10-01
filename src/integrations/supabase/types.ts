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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      app_coin_ledger: {
        Row: {
          amount: number
          created_at: string
          description: string
          id: string
          source_key: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          description: string
          id?: string
          source_key: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string
          id?: string
          source_key?: string
          user_id?: string
        }
        Relationships: []
      }
      app_notification_dismissals: {
        Row: {
          dismissed_at: string
          notification_id: string
          user_id: string
        }
        Insert: {
          dismissed_at?: string
          notification_id: string
          user_id: string
        }
        Update: {
          dismissed_at?: string
          notification_id?: string
          user_id?: string
        }
        Relationships: []
      }
      app_notification_reads: {
        Row: {
          created_at: string
          notification_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          notification_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          notification_id?: string
          user_id?: string
        }
        Relationships: []
      }
      app_notifications: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          id: string
          title: string
        }
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          id?: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          title?: string
        }
        Relationships: []
      }
      ai_search_usage: {
        Row: {
          period: string
          search_count: number
          updated_at: string
          user_id: string
        }
        Insert: {
          period: string
          search_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          period?: string
          search_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_quiz_attempts: {
        Row: {
          coins_awarded: number
          created_at: string
          id: string
          is_correct: boolean
          question_id: string
          quiz_date: string
          selected_option: number
          user_id: string
        }
        Insert: {
          coins_awarded?: number
          created_at?: string
          id?: string
          is_correct: boolean
          question_id: string
          quiz_date: string
          selected_option: number
          user_id: string
        }
        Update: {
          coins_awarded?: number
          created_at?: string
          id?: string
          is_correct?: boolean
          question_id?: string
          quiz_date?: string
          selected_option?: number
          user_id?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          country_code: string | null
          created_at: string
          display_name: string | null
          id: string
          invite_code: string
          coin_pass_expires_at: string | null
          subscription_active: boolean
          subscription_expiry: string | null
          subscription_started_at: string | null
          subscription_type: Database["public"]["Enums"]["subscription_plan"]
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          country_code?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          invite_code?: string
          coin_pass_expires_at?: string | null
          subscription_active?: boolean
          subscription_expiry?: string | null
          subscription_started_at?: string | null
          subscription_type?: Database["public"]["Enums"]["subscription_plan"]
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          country_code?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          invite_code?: string
          coin_pass_expires_at?: string | null
          subscription_active?: boolean
          subscription_expiry?: string | null
          subscription_started_at?: string | null
          subscription_type?: Database["public"]["Enums"]["subscription_plan"]
          updated_at?: string
        }
        Relationships: []
      }
      subscription_payments: {
        Row: {
          amount_kes: number
          amount_local: number | null
          created_at: string
          currency: string
          id: string
          metadata: Json | null
          method: string | null
          plan_id: Database["public"]["Enums"]["subscription_plan"]
          provider: string
          provider_ref: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_kes: number
          amount_local?: number | null
          created_at?: string
          currency?: string
          id?: string
          metadata?: Json | null
          method?: string | null
          plan_id: Database["public"]["Enums"]["subscription_plan"]
          provider?: string
          provider_ref?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_kes?: number
          amount_local?: number | null
          created_at?: string
          currency?: string
          id?: string
          metadata?: Json | null
          method?: string | null
          plan_id?: Database["public"]["Enums"]["subscription_plan"]
          provider?: string
          provider_ref?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      title_comments: {
        Row: {
          body: string
          created_at: string
          detail_path: string
          id: string
          media_type: string
          parent_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          detail_path: string
          id?: string
          media_type?: string
          parent_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          detail_path?: string
          id?: string
          media_type?: string
          parent_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "title_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "title_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      title_likes: {
        Row: {
          created_at: string
          detail_path: string
          id: string
          media_type: string
          title: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          detail_path: string
          id?: string
          media_type?: string
          title?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          detail_path?: string
          id?: string
          media_type?: string
          title?: string | null
          user_id?: string
        }
        Relationships: []
      }
      tv_link_codes: {
        Row: {
          code: string
          consumed: boolean
          created_at: string
          expires_at: string
          id: string
          token_hash: string | null
          user_id: string | null
        }
        Insert: {
          code: string
          consumed?: boolean
          created_at?: string
          expires_at?: string
          id?: string
          token_hash?: string | null
          user_id?: string | null
        }
        Update: {
          code?: string
          consumed?: boolean
          created_at?: string
          expires_at?: string
          id?: string
          token_hash?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_downloads: {
        Row: {
          created_at: string
          download_id: string
          downloaded_at: string | null
          episode: number
          filename: string
          id: string
          media_type: string
          plex_detail_path: string | null
          poster_url: string | null
          quality: number
          season: number
          size_mb: number | null
          source_url: string
          title: string
          tmdb_id: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          download_id: string
          downloaded_at?: string | null
          episode?: number
          filename: string
          id?: string
          media_type: string
          plex_detail_path?: string | null
          poster_url?: string | null
          quality?: number
          season?: number
          size_mb?: number | null
          source_url: string
          title: string
          tmdb_id: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          download_id?: string
          downloaded_at?: string | null
          episode?: number
          filename?: string
          id?: string
          media_type?: string
          plex_detail_path?: string | null
          poster_url?: string | null
          quality?: number
          season?: number
          size_mb?: number | null
          source_url?: string
          title?: string
          tmdb_id?: number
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
      watch_progress: {
        Row: {
          backdrop_path: string | null
          created_at: string
          duration_seconds: number
          episode: number
          episode_name: string | null
          id: string
          media_type: string
          plex_detail_path: string | null
          position_seconds: number
          poster_path: string | null
          season: number
          title: string
          tmdb_id: number
          updated_at: string
          user_id: string
        }
        Insert: {
          backdrop_path?: string | null
          created_at?: string
          duration_seconds?: number
          episode?: number
          episode_name?: string | null
          id?: string
          media_type: string
          plex_detail_path?: string | null
          position_seconds?: number
          poster_path?: string | null
          season?: number
          title: string
          tmdb_id: number
          updated_at?: string
          user_id: string
        }
        Update: {
          backdrop_path?: string | null
          created_at?: string
          duration_seconds?: number
          episode?: number
          episode_name?: string | null
          id?: string
          media_type?: string
          plex_detail_path?: string | null
          position_seconds?: number
          poster_path?: string | null
          season?: number
          title?: string
          tmdb_id?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_user_referral: {
        Args: { _invite_code: string; _referred_user_id: string }
        Returns: boolean
      }
      get_coin_account: {
        Args: { _user_id: string }
        Returns: {
          balance: number
          invite_code: string
          pass_expires_at: string | null
          rewarded_referrals: number
        }[]
      }
      get_coin_balance: {
        Args: { _user_id: string }
        Returns: number
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: { Args: never; Returns: undefined }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      expire_subscriptions: { Args: never; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_subscription_active: { Args: { _user_id: string }; Returns: boolean }
      submit_daily_quiz_answer: {
        Args: {
          _correct_option: number
          _question_id: string
          _quiz_date: string
          _reward: number
          _selected_option: number
          _user_id: string
        }
        Returns: {
          already_answered: boolean
          balance: number
          coins_awarded: number
          is_correct: boolean
        }[]
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      redeem_coin_pass: {
        Args: { _request_id: string; _user_id: string }
        Returns: {
          balance: number
          pass_expires_at: string | null
          redeemed: boolean
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "user"
      subscription_plan:
        | "free"
        | "premium_2weeks"
        | "premium_monthly"
        | "premium_yearly"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user"],
      subscription_plan: [
        "free",
        "premium_2weeks",
        "premium_monthly",
        "premium_yearly",
      ],
    },
  },
} as const
