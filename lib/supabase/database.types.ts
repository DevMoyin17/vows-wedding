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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json | null
          id: number
          invitation_id: string | null
          order_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          id?: never
          invitation_id?: string | null
          order_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          id?: never
          invitation_id?: string | null
          order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      guests: {
        Row: {
          created_at: string
          group_label: string | null
          id: string
          invitation_id: string
          name: string
          phone: string | null
          seats_allowed: number
          sent_at: string | null
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_label?: string | null
          id?: string
          invitation_id: string
          name: string
          phone?: string | null
          seats_allowed?: number
          sent_at?: string | null
          token?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          group_label?: string | null
          id?: string
          invitation_id?: string
          name?: string
          phone?: string | null
          seats_allowed?: number
          sent_at?: string | null
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guests_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
        ]
      }
      invitation_shares: {
        Row: {
          created_at: string
          invitation_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          invitation_id: string
          token: string
        }
        Update: {
          created_at?: string
          invitation_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitation_shares_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: true
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          draft_content: NonNullable<Json>
          expires_at: string | null
          id: string
          owner_id: string | null
          package: Database["public"]["Enums"]["invitation_package"]
          paid_package: Database["public"]["Enums"]["invitation_package"] | null
          published_at: string | null
          rsvp_deadline: string | null
          shared_seat_cap: number
          slug: string
          status: Database["public"]["Enums"]["invitation_status"]
          template: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          created_at?: string
          draft_content?: NonNullable<Json>
          expires_at?: string | null
          id?: string
          owner_id?: string | null
          package?: Database["public"]["Enums"]["invitation_package"]
          paid_package?:
            | Database["public"]["Enums"]["invitation_package"]
            | null
          published_at?: string | null
          rsvp_deadline?: string | null
          shared_seat_cap?: number
          slug: string
          status?: Database["public"]["Enums"]["invitation_status"]
          template: string
          updated_at?: string
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          draft_content?: NonNullable<Json>
          expires_at?: string | null
          id?: string
          owner_id?: string | null
          package?: Database["public"]["Enums"]["invitation_package"]
          paid_package?:
            | Database["public"]["Enums"]["invitation_package"]
            | null
          published_at?: string | null
          rsvp_deadline?: string | null
          shared_seat_cap?: number
          slug?: string
          status?: Database["public"]["Enums"]["invitation_status"]
          template?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_template_fkey"
            columns: ["template"]
            isOneToOne: false
            referencedRelation: "templates"
            referencedColumns: ["slug"]
          },
        ]
      }
      mail_log: {
        Row: {
          id: number
          invitation_id: string | null
          kind: string
          sent_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: never
          invitation_id?: string | null
          kind: string
          sent_at?: string
          user_id?: string | null
        }
        Update: {
          id?: never
          invitation_id?: string | null
          kind?: string
          sent_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mail_log_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mail_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      media: {
        Row: {
          bytes: number
          created_at: string
          height: number | null
          id: string
          invitation_id: string
          kind: Database["public"]["Enums"]["media_kind"]
          mime: string
          owner_id: string
          path: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          bytes: number
          created_at?: string
          height?: number | null
          id?: string
          invitation_id: string
          kind: Database["public"]["Enums"]["media_kind"]
          mime: string
          owner_id: string
          path: string
          width?: number | null
        }
        Update: {
          bytes?: number
          created_at?: string
          height?: number | null
          id?: string
          invitation_id?: string
          kind?: Database["public"]["Enums"]["media_kind"]
          mime?: string
          owner_id?: string
          path?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "media_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          amount_kobo: number
          created_at: string
          currency: string
          id: string
          invitation_id: string | null
          kind: Database["public"]["Enums"]["order_kind"]
          package: Database["public"]["Enums"]["invitation_package"]
          paid_at: string | null
          provider: string
          provider_payload: Json | null
          provider_reference: string | null
          status: Database["public"]["Enums"]["order_status"]
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_kobo: number
          created_at?: string
          currency?: string
          id?: string
          invitation_id?: string | null
          kind: Database["public"]["Enums"]["order_kind"]
          package: Database["public"]["Enums"]["invitation_package"]
          paid_at?: string | null
          provider?: string
          provider_payload?: Json | null
          provider_reference?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount_kobo?: number
          created_at?: string
          currency?: string
          id?: string
          invitation_id?: string | null
          kind?: Database["public"]["Enums"]["order_kind"]
          package?: Database["public"]["Enums"]["invitation_package"]
          paid_at?: string | null
          provider?: string
          provider_payload?: Json | null
          provider_reference?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          active: boolean
          package: Database["public"]["Enums"]["invitation_package"]
          price_kobo: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          package: Database["public"]["Enums"]["invitation_package"]
          price_kobo: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          package?: Database["public"]["Enums"]["invitation_package"]
          price_kobo?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
      reserved_slugs: {
        Row: {
          slug: string
        }
        ComputedFields: never
        Insert: {
          slug: string
        }
        Update: {
          slug?: string
        }
        Relationships: []
      }
      rsvps: {
        Row: {
          attending_count: number
          choice: Database["public"]["Enums"]["rsvp_choice"]
          created_at: string
          guest_id: string | null
          id: string
          invitation_id: string
          name: string
          note: string | null
          phone: string | null
          phone_normalized: string | null
          source: Database["public"]["Enums"]["rsvp_source"]
          updated_at: string
          _reply_json: Json | null
        }
        ComputedFields: "_reply_json"
        Insert: {
          attending_count: number
          choice: Database["public"]["Enums"]["rsvp_choice"]
          created_at?: string
          guest_id?: string | null
          id?: string
          invitation_id: string
          name: string
          note?: string | null
          phone?: string | null
          phone_normalized?: string | null
          source: Database["public"]["Enums"]["rsvp_source"]
          updated_at?: string
        }
        Update: {
          attending_count?: number
          choice?: Database["public"]["Enums"]["rsvp_choice"]
          created_at?: string
          guest_id?: string | null
          id?: string
          invitation_id?: string
          name?: string
          note?: string | null
          phone?: string | null
          phone_normalized?: string | null
          source?: Database["public"]["Enums"]["rsvp_source"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rsvps_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rsvps_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
        ]
      }
      slug_redirects: {
        Row: {
          created_at: string
          invitation_id: string
          old_slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          invitation_id: string
          old_slug: string
        }
        Update: {
          created_at?: string
          invitation_id?: string
          old_slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "slug_redirects_invitation_id_fkey"
            columns: ["invitation_id"]
            isOneToOne: false
            referencedRelation: "invitations"
            referencedColumns: ["id"]
          },
        ]
      }
      templates: {
        Row: {
          active: boolean
          created_at: string
          min_package: Database["public"]["Enums"]["invitation_package"]
          name: string
          slug: string
          sort: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          min_package: Database["public"]["Enums"]["invitation_package"]
          name: string
          slug: string
          sort?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          min_package?: Database["public"]["Enums"]["invitation_package"]
          name?: string
          slug?: string
          sort?: number
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _check_reply: {
        Args: { p_choice: string; p_count: number; p_note: string }
        Returns: undefined
      }
      _reply_json: {
        Args: {
          r: Omit<
            Database["public"]["Tables"]["rsvps"]["Row"],
            Database["public"]["Tables"]["rsvps"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      admin_grant_package: {
        Args: {
          p_invitation: string
          p_package: Database["public"]["Enums"]["invitation_package"]
          p_reason: string
        }
        Returns: undefined
      }
      admin_mark_refunded: {
        Args: { p_note: string; p_order: string }
        Returns: undefined
      }
      admin_reserve_slug: {
        Args: { p_reserve: boolean; p_slug: string }
        Returns: undefined
      }
      admin_set_expiry: {
        Args: { p_expires: string; p_invitation: string; p_reason: string }
        Returns: undefined
      }
      admin_set_invitation_status: {
        Args: {
          p_invitation: string
          p_reason: string
          p_status: Database["public"]["Enums"]["invitation_status"]
        }
        Returns: undefined
      }
      admin_set_price: {
        Args: {
          p_package: Database["public"]["Enums"]["invitation_package"]
          p_price_kobo: number
        }
        Returns: undefined
      }
      admin_set_role: {
        Args: {
          p_role: Database["public"]["Enums"]["app_role"]
          p_user: string
        }
        Returns: undefined
      }
      admin_set_template: {
        Args: {
          p_active: boolean
          p_min: Database["public"]["Enums"]["invitation_package"]
          p_slug: string
        }
        Returns: undefined
      }
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      attach_checkout: {
        Args: { p_checkout: string; p_order: string }
        Returns: undefined
      }
      change_slug: {
        Args: { p_invitation: string; p_slug: string }
        Returns: undefined
      }
      check_slug: { Args: { p_slug: string }; Returns: string }
      complete_order: {
        Args: {
          p_amount_kobo: number
          p_currency: string
          p_order: string
          p_payload: Json
          p_provider_reference: string
        }
        Returns: Json
      }
      create_order: { Args: { p_invitation: string }; Returns: Json }
      get_guest: { Args: { p_slug: string; p_token: string }; Returns: Json }
      get_invitation: { Args: { p_slug: string }; Returns: Json }
      invitation_route: { Args: { p_slug: string }; Returns: Json }
      normalize_phone: { Args: { p_phone: string }; Returns: string }
      preview_by_token: { Args: { p_token: string }; Returns: Json }
      preview_token: { Args: { p_invitation: string }; Returns: string }
      publish_invitation: { Args: { p_invitation: string }; Returns: Json }
      share_preview: { Args: { p_invitation: string }; Returns: string }
      stop_sharing_preview: {
        Args: { p_invitation: string }
        Returns: undefined
      }
      submit_rsvp_personal: {
        Args: {
          p_choice: string
          p_count: number
          p_note?: string
          p_slug: string
          p_token: string
        }
        Returns: Json
      }
      submit_rsvp_shared: {
        Args: {
          p_choice: string
          p_count: number
          p_name: string
          p_note?: string
          p_phone: string
          p_slug: string
        }
        Returns: Json
      }
    }
    Enums: {
      app_role: "couple" | "admin"
      invitation_package: "essential" | "signature" | "luxe"
      invitation_status: "draft" | "published" | "archived"
      media_kind: "photo" | "audio"
      order_kind: "purchase" | "upgrade"
      order_status: "pending" | "paid" | "failed" | "cancelled" | "refunded"
      rsvp_choice: "accepts" | "declines"
      rsvp_source: "personal" | "shared"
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
      app_role: ["couple", "admin"],
      invitation_package: ["essential", "signature", "luxe"],
      invitation_status: ["draft", "published", "archived"],
      media_kind: ["photo", "audio"],
      order_kind: ["purchase", "upgrade"],
      order_status: ["pending", "paid", "failed", "cancelled", "refunded"],
      rsvp_choice: ["accepts", "declines"],
      rsvp_source: ["personal", "shared"],
    },
  },
} as const
