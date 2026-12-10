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
      admin_audit: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          created_at: string
          id: string
          target_email: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          id?: string
          target_email?: string | null
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          id?: string
          target_email?: string | null
        }
        Relationships: []
      }
      admin_invites: {
        Row: {
          created_at: string
          email: string
          id: string
          invited_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          invited_by?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          invited_by?: string | null
        }
        Relationships: []
      }
      site_catalog: {
        Row: {
          catalog: NonNullable<Json>
          id: string
          note: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          catalog?: NonNullable<Json>
          id: string
          note?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          catalog?: NonNullable<Json>
          id?: string
          note?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      site_catalog_history: {
        Row: {
          catalog: NonNullable<Json>
          id: string
          note: string | null
          replaced_at: string
          saved_at: string
          saved_by: string | null
        }
        ComputedFields: never
        Insert: {
          catalog: NonNullable<Json>
          id?: string
          note?: string | null
          replaced_at?: string
          saved_at: string
          saved_by?: string | null
        }
        Update: {
          catalog?: NonNullable<Json>
          id?: string
          note?: string | null
          replaced_at?: string
          saved_at?: string
          saved_by?: string | null
        }
        Relationships: []
      }
      site_content: {
        Row: {
          content: NonNullable<Json>
          id: string
          note: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          id: string
          note?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          content?: NonNullable<Json>
          id?: string
          note?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      site_content_history: {
        Row: {
          content: NonNullable<Json>
          id: string
          note: string | null
          replaced_at: string
          saved_at: string
          saved_by: string | null
        }
        ComputedFields: never
        Insert: {
          content: NonNullable<Json>
          id?: string
          note?: string | null
          replaced_at?: string
          saved_at: string
          saved_by?: string | null
        }
        Update: {
          content?: NonNullable<Json>
          id?: string
          note?: string | null
          replaced_at?: string
          saved_at?: string
          saved_by?: string | null
        }
        Relationships: []
      }
      site_rates: {
        Row: {
          config: NonNullable<Json>
          id: string
          note: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          id: string
          note?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          config?: NonNullable<Json>
          id?: string
          note?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      site_rates_history: {
        Row: {
          config: NonNullable<Json>
          id: string
          note: string | null
          replaced_at: string
          saved_at: string
          saved_by: string | null
        }
        ComputedFields: never
        Insert: {
          config: NonNullable<Json>
          id?: string
          note?: string | null
          replaced_at?: string
          saved_at: string
          saved_by?: string | null
        }
        Update: {
          config?: NonNullable<Json>
          id?: string
          note?: string | null
          replaced_at?: string
          saved_at?: string
          saved_by?: string | null
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          accent_theme: string
          desktop_journey_mode: string
          fleet_show_models: boolean
          id: string
          map_3d_aircraft: string[]
          map_3d_models: boolean
          mobile_journey_mode: string
          show_3d_models: boolean
          show_traffic_pattern: boolean
          traffic_pattern_mode: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          accent_theme?: string
          desktop_journey_mode?: string
          fleet_show_models?: boolean
          id: string
          map_3d_aircraft?: string[]
          map_3d_models?: boolean
          mobile_journey_mode?: string
          show_3d_models?: boolean
          show_traffic_pattern?: boolean
          traffic_pattern_mode?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          accent_theme?: string
          desktop_journey_mode?: string
          fleet_show_models?: boolean
          id?: string
          map_3d_aircraft?: string[]
          map_3d_models?: boolean
          mobile_journey_mode?: string
          show_3d_models?: boolean
          show_traffic_pattern?: boolean
          traffic_pattern_mode?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      training_plan_leads: {
        Row: {
          aircraft_note: string | null
          airport_pickup: boolean
          buffered_total: number | null
          car: boolean
          contingency: number | null
          created_at: string
          email: string
          estimated_total: number
          first_name: string
          housing: boolean
          id: string
          ip_hash: string | null
          last_name: string
          notes: string | null
          phone: string
          preferred_location: string
          ratings_held: string[]
          ratings_planned: string[]
          source_url: string | null
          target_start_date: string | null
          training_days: number
        }
        ComputedFields: never
        Insert: {
          aircraft_note?: string | null
          airport_pickup?: boolean
          buffered_total?: number | null
          car?: boolean
          contingency?: number | null
          created_at?: string
          email: string
          estimated_total?: number
          first_name: string
          housing?: boolean
          id?: string
          ip_hash?: string | null
          last_name: string
          notes?: string | null
          phone: string
          preferred_location: string
          ratings_held?: string[]
          ratings_planned?: string[]
          source_url?: string | null
          target_start_date?: string | null
          training_days?: number
        }
        Update: {
          aircraft_note?: string | null
          airport_pickup?: boolean
          buffered_total?: number | null
          car?: boolean
          contingency?: number | null
          created_at?: string
          email?: string
          estimated_total?: number
          first_name?: string
          housing?: boolean
          id?: string
          ip_hash?: string | null
          last_name?: string
          notes?: string | null
          phone?: string
          preferred_location?: string
          ratings_held?: string[]
          ratings_planned?: string[]
          source_url?: string | null
          target_start_date?: string | null
          training_days?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          added_by: string | null
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string | null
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
      accept_admin_invite: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      add_admin_by_email: { Args: { _email: string }; Returns: string }
      admin_log: {
        Args: { _action: string; _actor: string; _target_email: string }
        Returns: undefined
      }
      admin_require_owner: { Args: Record<PropertyKey, never>; Returns: string }
      cancel_admin_invite: { Args: { _email: string }; Returns: undefined }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      list_admins: {
        Args: Record<PropertyKey, never>
        Returns: {
          added_at: string
          added_by_email: string
          email: string
          kind: string
          role: string
          user_id: string
        }[]
      }
      recent_lead_count: { Args: { _ip_hash: string }; Returns: number }
      remove_admin: { Args: { _user_id: string }; Returns: undefined }
      transfer_ownership: { Args: { _email: string }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user" | "owner"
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
      app_role: ["admin", "moderator", "user", "owner"],
    },
  },
} as const
