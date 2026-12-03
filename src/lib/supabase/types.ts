export type PracticeDifficulty = "easy" | "medium" | "hard";

export interface LeaderboardEntryRow {
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  xp: number;
  streak: number;
  rank: number;
}

export interface PracticeCompletionRpcRow {
  newly_completed: boolean;
  xp_awarded: number;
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
      daily_challenges: {
        Row: {
          id: string;
          challenge_date: string;
          title: string;
          summary: string;
          statement: string;
          difficulty: PracticeDifficulty;
          xp_reward: number;
          starter_code: string;
          solution_code: string;
          steps: unknown | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          challenge_date: string;
          title: string;
          summary: string;
          statement: string;
          difficulty: PracticeDifficulty;
          xp_reward?: number;
          starter_code: string;
          solution_code: string;
          steps?: unknown | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          challenge_date?: string;
          title?: string;
          summary?: string;
          statement?: string;
          difficulty?: PracticeDifficulty;
          xp_reward?: number;
          starter_code?: string;
          solution_code?: string;
          steps?: unknown | null;
          created_at?: string;
        };
        Relationships: [];
      };
      practice_exercises: {
        Row: {
          id: string;
          slug: string;
          title: string;
          summary: string;
          statement: string;
          difficulty: PracticeDifficulty;
          tactics: string[];
          xp_reward: number;
          starter_code: string;
          solution_code: string;
          steps: unknown | null;
          is_published: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          summary: string;
          statement: string;
          difficulty: PracticeDifficulty;
          tactics?: string[];
          xp_reward?: number;
          starter_code: string;
          solution_code: string;
          steps?: unknown | null;
          is_published?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          title?: string;
          summary?: string;
          statement?: string;
          difficulty?: PracticeDifficulty;
          tactics?: string[];
          xp_reward?: number;
          starter_code?: string;
          solution_code?: string;
          steps?: unknown | null;
          is_published?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      daily_challenge_completions: {
        Row: {
          user_id: string;
          challenge_id: string;
          completed_at: string;
        };
        Insert: {
          user_id: string;
          challenge_id: string;
          completed_at?: string;
        };
        Update: {
          user_id?: string;
          challenge_id?: string;
          completed_at?: string;
        };
        Relationships: [];
      };
      practice_completions: {
        Row: {
          user_id: string;
          exercise_id: string;
          completed_at: string;
        };
        Insert: {
          user_id: string;
          exercise_id: string;
          completed_at?: string;
        };
        Update: {
          user_id?: string;
          exercise_id?: string;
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
      complete_daily_challenge: {
        Args: {
          p_challenge_id: string;
        };
        Returns: PracticeCompletionRpcRow[];
      };
      complete_practice_exercise: {
        Args: {
          p_exercise_id: string;
        };
        Returns: PracticeCompletionRpcRow[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type LessonCompletionRow =
  Database["public"]["Tables"]["lesson_completions"]["Row"];
export type DailyChallengeRow =
  Database["public"]["Tables"]["daily_challenges"]["Row"];
export type PracticeExerciseRow =
  Database["public"]["Tables"]["practice_exercises"]["Row"];
