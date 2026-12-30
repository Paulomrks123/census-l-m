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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      anexos: {
        Row: {
          animal_id: string | null
          created_at: string
          created_by: string | null
          id: string
          mime_type: string | null
          nome_arquivo: string
          registro_saude_id: string | null
          solicitacao_id: string | null
          storage_path: string
          tamanho_bytes: number | null
        }
        ComputedFields: never
        Insert: {
          animal_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          mime_type?: string | null
          nome_arquivo: string
          registro_saude_id?: string | null
          solicitacao_id?: string | null
          storage_path: string
          tamanho_bytes?: number | null
        }
        Update: {
          animal_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          mime_type?: string | null
          nome_arquivo?: string
          registro_saude_id?: string | null
          solicitacao_id?: string | null
          storage_path?: string
          tamanho_bytes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "anexos_animal_id_fkey"
            columns: ["animal_id"]
            isOneToOne: false
            referencedRelation: "animais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anexos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anexos_registro_saude_id_fkey"
            columns: ["registro_saude_id"]
            isOneToOne: false
            referencedRelation: "registros_saude"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "anexos_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "solicitacoes_publicas"
            referencedColumns: ["id"]
          },
        ]
      }
      animais: {
        Row: {
          castrado: boolean
          chacara_id: string | null
          cor: string | null
          created_at: string
          created_by: string | null
          data_nascimento: string | null
          especie: string
          foto_path: string | null
          id: string
          idade_estimada: string | null
          microchip: string | null
          nome: string
          observacoes: string | null
          porte: string | null
          raca: string | null
          rua_id: string | null
          sexo: string
          status: string
          tutor_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          castrado?: boolean
          chacara_id?: string | null
          cor?: string | null
          created_at?: string
          created_by?: string | null
          data_nascimento?: string | null
          especie: string
          foto_path?: string | null
          id?: string
          idade_estimada?: string | null
          microchip?: string | null
          nome: string
          observacoes?: string | null
          porte?: string | null
          raca?: string | null
          rua_id?: string | null
          sexo?: string
          status?: string
          tutor_id?: string | null
          updated_at?: string
        }
        Update: {
          castrado?: boolean
          chacara_id?: string | null
          cor?: string | null
          created_at?: string
          created_by?: string | null
          data_nascimento?: string | null
          especie?: string
          foto_path?: string | null
          id?: string
          idade_estimada?: string | null
          microchip?: string | null
          nome?: string
          observacoes?: string | null
          porte?: string | null
          raca?: string | null
          rua_id?: string | null
          sexo?: string
          status?: string
          tutor_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "animais_chacara_id_fkey"
            columns: ["chacara_id"]
            isOneToOne: false
            referencedRelation: "chacaras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "animais_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "animais_rua_id_fkey"
            columns: ["rua_id"]
            isOneToOne: false
            referencedRelation: "ruas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "animais_tutor_id_fkey"
            columns: ["tutor_id"]
            isOneToOne: false
            referencedRelation: "tutores"
            referencedColumns: ["id"]
          },
        ]
      }
      auditoria: {
        Row: {
          acao: string
          actor_id: string | null
          created_at: string
          dados_anteriores: Json | null
          dados_novos: Json | null
          entidade: string
          entidade_id: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          actor_id?: string | null
          created_at?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          entidade: string
          entidade_id?: string | null
          id?: string
        }
        Update: {
          acao?: string
          actor_id?: string | null
          created_at?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          entidade?: string
          entidade_id?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "auditoria_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chacaras: {
        Row: {
          ativo: boolean
          codigo: string | null
          created_at: string
          id: string
          nome: string
          setor_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo?: string | null
          created_at?: string
          id?: string
          nome: string
          setor_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          codigo?: string | null
          created_at?: string
          id?: string
          nome?: string
          setor_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chacaras_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "setores"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          active: boolean
          created_at: string
          full_name: string
          id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          full_name?: string
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      registros_saude: {
        Row: {
          animal_id: string
          created_at: string
          created_by: string | null
          data_aplicacao: string | null
          id: string
          observacoes: string | null
          proxima_dose: string | null
          tipo: string
          titulo: string
          updated_at: string
          veterinario: string | null
        }
        ComputedFields: never
        Insert: {
          animal_id: string
          created_at?: string
          created_by?: string | null
          data_aplicacao?: string | null
          id?: string
          observacoes?: string | null
          proxima_dose?: string | null
          tipo: string
          titulo: string
          updated_at?: string
          veterinario?: string | null
        }
        Update: {
          animal_id?: string
          created_at?: string
          created_by?: string | null
          data_aplicacao?: string | null
          id?: string
          observacoes?: string | null
          proxima_dose?: string | null
          tipo?: string
          titulo?: string
          updated_at?: string
          veterinario?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "registros_saude_animal_id_fkey"
            columns: ["animal_id"]
            isOneToOne: false
            referencedRelation: "animais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registros_saude_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ruas: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          setor_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          setor_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          setor_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ruas_setor_id_fkey"
            columns: ["setor_id"]
            isOneToOne: false
            referencedRelation: "setores"
            referencedColumns: ["id"]
          },
        ]
      }
      setores: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          id: string
          nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      solicitacoes_publicas: {
        Row: {
          animal_id: string | null
          castrado: boolean
          chacara_id: string | null
          complemento: string | null
          cor: string | null
          created_at: string
          documento_tutor: string | null
          email_tutor: string | null
          especie: string
          foto_path: string | null
          id: string
          idade_estimada: string | null
          nome_animal: string
          nome_tutor: string
          numero: string | null
          observacoes: string | null
          porte: string | null
          protocolo: string
          raca: string | null
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          rua_id: string | null
          sexo: string
          status: string
          telefone_tutor: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          animal_id?: string | null
          castrado?: boolean
          chacara_id?: string | null
          complemento?: string | null
          cor?: string | null
          created_at?: string
          documento_tutor?: string | null
          email_tutor?: string | null
          especie: string
          foto_path?: string | null
          id?: string
          idade_estimada?: string | null
          nome_animal: string
          nome_tutor: string
          numero?: string | null
          observacoes?: string | null
          porte?: string | null
          protocolo?: string
          raca?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          rua_id?: string | null
          sexo?: string
          status?: string
          telefone_tutor?: string | null
          updated_at?: string
        }
        Update: {
          animal_id?: string | null
          castrado?: boolean
          chacara_id?: string | null
          complemento?: string | null
          cor?: string | null
          created_at?: string
          documento_tutor?: string | null
          email_tutor?: string | null
          especie?: string
          foto_path?: string | null
          id?: string
          idade_estimada?: string | null
          nome_animal?: string
          nome_tutor?: string
          numero?: string | null
          observacoes?: string | null
          porte?: string | null
          protocolo?: string
          raca?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          rua_id?: string | null
          sexo?: string
          status?: string
          telefone_tutor?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "solicitacoes_publicas_animal_id_fkey"
            columns: ["animal_id"]
            isOneToOne: false
            referencedRelation: "animais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_publicas_chacara_id_fkey"
            columns: ["chacara_id"]
            isOneToOne: false
            referencedRelation: "chacaras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_publicas_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_publicas_rua_id_fkey"
            columns: ["rua_id"]
            isOneToOne: false
            referencedRelation: "ruas"
            referencedColumns: ["id"]
          },
        ]
      }
      tutores: {
        Row: {
          chacara_id: string | null
          complemento: string | null
          created_at: string
          created_by: string | null
          documento: string | null
          email: string | null
          id: string
          nome_completo: string
          numero: string | null
          observacoes: string | null
          rua_id: string | null
          telefone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chacara_id?: string | null
          complemento?: string | null
          created_at?: string
          created_by?: string | null
          documento?: string | null
          email?: string | null
          id?: string
          nome_completo: string
          numero?: string | null
          observacoes?: string | null
          rua_id?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          chacara_id?: string | null
          complemento?: string | null
          created_at?: string
          created_by?: string | null
          documento?: string | null
          email?: string | null
          id?: string
          nome_completo?: string
          numero?: string | null
          observacoes?: string | null
          rua_id?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tutores_chacara_id_fkey"
            columns: ["chacara_id"]
            isOneToOne: false
            referencedRelation: "chacaras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tutores_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tutores_rua_id_fkey"
            columns: ["rua_id"]
            isOneToOne: false
            referencedRelation: "ruas"
            referencedColumns: ["id"]
          },
        ]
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
      consultar_protocolo: {
        Args: { p_protocolo: string }
        Returns: {
          created_at: string
          protocolo: string
          status: string
          updated_at: string
        }[]
      }
      gerar_protocolo: { Args: Record<PropertyKey, never>; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      review_public_request: {
        Args: {
          p_decisao: string
          p_request_id: string
          p_review_notes?: string
        }
        Returns: string
      }
      submit_public_request: { Args: { p_payload: Json }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "operador"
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
      app_role: ["admin", "operador"],
    },
  },
} as const
