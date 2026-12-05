export type PracticeDifficulty = "easy" | "medium" | "hard" | "expert";

export interface LeaderboardEntryRow {
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  xp: number;
  streak: number;
  rank: number;
}

export interface CompletionRpcRow {
  newly_completed: boolean;
  xp_awarded: number;
}

export type PracticeCompletionRpcRow = CompletionRpcRow;

export interface Database {
  public: {
    Tables: {
      units: {
        Row: {
          id: string;
          slug: string;
          order_index: number;
          title: string;
          summary: string;
          coming_soon: boolean;
          is_published: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          order_index: number;
          title: string;
          summary: string;
          coming_soon?: boolean;
          is_published?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          order_index?: number;
          title?: string;
          summary?: string;
          coming_soon?: boolean;
          is_published?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      lessons: {
        Row: {
          id: string;
          unit_id: string;
          slug: string;
          order_index: number;
          title: string;
          short_title: string;
          summary: string;
          xp_reward: number;
          steps: unknown;
          lesson_kind: "lesson" | "exam";
          coming_soon: boolean;
          is_published: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          unit_id: string;
          slug: string;
          order_index: number;
          title: string;
          short_title: string;
          summary: string;
          xp_reward?: number;
          steps?: unknown;
          lesson_kind?: "lesson" | "exam";
          coming_soon?: boolean;
          is_published?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          unit_id?: string;
          slug?: string;
          order_index?: number;
          title?: string;
          short_title?: string;
          summary?: string;
          xp_reward?: number;
          steps?: unknown;
          lesson_kind?: "lesson" | "exam";
          coming_soon?: boolean;
          is_published?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          avatar_url: string | null;
          xp: number;
          streak: number;
          last_active_date: string | null;
          onboarding_completed: boolean;
          skill_level: number;
          placement_lesson_slug: string | null;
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
          onboarding_completed?: boolean;
          skill_level?: number;
          placement_lesson_slug?: string | null;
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
          onboarding_completed?: boolean;
          skill_level?: number;
          placement_lesson_slug?: string | null;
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
      complete_lesson: {
        Args: {
          p_lesson_slug: string;
        };
        Returns: CompletionRpcRow[];
      };
      sync_guest_lessons: {
        Args: {
          p_lesson_slugs: string[];
        };
        Returns: number;
      };
      complete_onboarding: {
        Args: {
          p_display_name: string;
          p_avatar_url?: string | null;
          p_skill_level: number;
          p_placement_lesson_slug?: string | null;
        };
        Returns: undefined;
      };
      unlock_via_unit_exam: {
        Args: {
          p_target_lesson_slug: string;
        };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type UnitRow = Database["public"]["Tables"]["units"]["Row"];
export type LessonRow = Database["public"]["Tables"]["lessons"]["Row"];
export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type LessonCompletionRow =
  Database["public"]["Tables"]["lesson_completions"]["Row"];
export type DailyChallengeRow =
  Database["public"]["Tables"]["daily_challenges"]["Row"];
export type PracticeExerciseRow =
  Database["public"]["Tables"]["practice_exercises"]["Row"];
