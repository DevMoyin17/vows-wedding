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
      guests: {
        Row: {
          created_at: string
          group_label: string | null
          id: string
          invitation_id: string
          name: string
          phone: string | null
          seats_allowed: number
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
      invitations: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          id: string
          owner_id: string | null
          package: Database["public"]["Enums"]["invitation_package"]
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
          id?: string
          owner_id?: string | null
          package?: Database["public"]["Enums"]["invitation_package"]
          published_at?: string | null
          rsvp_deadline?: string | null
          shared_seat_cap?: number
          slug: string
          status?: Database["public"]["Enums"]["invitation_status"]
          template?: string
          updated_at?: string
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          id?: string
          owner_id?: string | null
          package?: Database["public"]["Enums"]["invitation_package"]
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
        ]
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
      get_guest: { Args: { p_slug: string; p_token: string }; Returns: Json }
      get_invitation: { Args: { p_slug: string }; Returns: Json }
      invitation_route: { Args: { p_slug: string }; Returns: Json }
      normalize_phone: { Args: { p_phone: string }; Returns: string }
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
      rsvp_choice: ["accepts", "declines"],
      rsvp_source: ["personal", "shared"],
    },
  },
} as const
