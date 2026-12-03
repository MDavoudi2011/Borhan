export interface LeaderboardEntryRow {
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  xp: number;
  streak: number;
  rank: number;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          avatar_url: string | null;
          xp: number;
          streak: number;
          last_active_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          avatar_url?: string | null;
          xp?: number;
          streak?: number;
          last_active_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          avatar_url?: string | null;
          xp?: number;
          streak?: number;
          last_active_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      lesson_completions: {
        Row: {
          user_id: string;
          lesson_slug: string;
          completed_at: string;
        };
        Insert: {
          user_id: string;
          lesson_slug: string;
          completed_at?: string;
        };
        Update: {
          user_id?: string;
          lesson_slug?: string;
          completed_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_leaderboard: {
        Args: {
          limit_count?: number;
        };
        Returns: LeaderboardEntryRow[];
      };
      get_my_rank: {
        Args: Record<string, never>;
        Returns: LeaderboardEntryRow[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type LessonCompletionRow =
  Database["public"]["Tables"]["lesson_completions"]["Row"];
