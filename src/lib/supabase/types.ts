export type PracticeDifficulty = "easy" | "medium" | "hard" | "expert";
export type ProfileRole = "user" | "admin";
export type ForumPostType = "question" | "theorem" | "discussion";
export type ForumTagSlug =
  | "basics"
  | "tactics"
  | "induction"
  | "logic"
  | "code-error"
  | "nat"
  | "guide";
export type ForumTargetType = "post" | "answer";
export type ForumFeedFilter = "latest" | "unanswered" | "popular" | "solved";
export type LeaderboardCategory = "xp" | "streak" | "community";
export type ProjectVisibility = "public" | "private";
export type ProjectTagSlug =
  | "number-theory"
  | "logic"
  | "algebra"
  | "induction"
  | "combinatorics"
  | "analysis"
  | "algorithms"
  | "sandbox";

export interface LeaderboardCategoryEntryRow {
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  xp: number;
  streak: number;
  reputation: number;
  posts_count: number;
  answers_count: number;
  rank: number;
}

export interface ForumContributorRow {
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  reputation: number;
  role: ProfileRole;
  posts_count: number;
  answers_count: number;
}

export interface ForumFeedItemRow {
  id: string;
  author_id: string;
  author_name: string | null;
  author_avatar_url: string | null;
  author_reputation: number;
  author_role: ProfileRole;
  title: string;
  body: string;
  has_lean_code: boolean;
  post_type: ForumPostType;
  tags: string[];
  linked_lesson_slug: string | null;
  linked_exercise_slug: string | null;
  linked_project_id?: string | null;
  linked_project_slug?: string | null;
  linked_project_title?: string | null;
  is_pinned: boolean;
  is_closed: boolean;
  accepted_answer_id: string | null;
  has_verified_proof: boolean;
  upvotes_count: number;
  answers_count: number;
  viewer_voted: boolean;
  created_at: string;
  updated_at: string;
}

export interface ForumPostDetailRow {
  id: string;
  author_id: string;
  author_name: string | null;
  author_avatar_url: string | null;
  author_reputation: number;
  author_role: ProfileRole;
  title: string;
  body: string;
  lean_code: string | null;
  post_type: ForumPostType;
  tags: string[];
  linked_lesson_slug: string | null;
  linked_exercise_slug: string | null;
  linked_project_id?: string | null;
  linked_project_slug?: string | null;
  linked_project_title?: string | null;
  is_pinned: boolean;
  is_closed: boolean;
  accepted_answer_id: string | null;
  upvotes_count: number;
  answers_count: number;
  viewer_voted: boolean;
  created_at: string;
  updated_at: string;
}

export interface ForumAnswerDetailRow {
  id: string;
  post_id: string;
  author_id: string;
  author_name: string | null;
  author_avatar_url: string | null;
  author_reputation: number;
  author_role: ProfileRole;
  body: string;
  lean_code: string | null;
  is_proof_verified: boolean;
  upvotes_count: number;
  viewer_voted: boolean;
  created_at: string;
  updated_at: string;
}

export interface ForumVoteRpcRow {
  voted: boolean;
  upvotes_count: number;
}

export interface AcceptForumAnswerRpcRow {
  accepted_answer_id: string | null;
  xp_awarded: number;
  reputation_delta: number;
}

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
          reputation: number;
          role: ProfileRole;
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
          reputation?: number;
          role?: ProfileRole;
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
          reputation?: number;
          role?: ProfileRole;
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
      forum_posts: {
        Row: {
          id: string;
          author_id: string;
          title: string;
          body: string;
          lean_code: string | null;
          post_type: ForumPostType;
          tags: string[];
          linked_lesson_slug: string | null;
          linked_exercise_slug: string | null;
          linked_project_id: string | null;
          is_pinned: boolean;
          is_closed: boolean;
          accepted_answer_id: string | null;
          upvotes_count: number;
          answers_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          author_id: string;
          title: string;
          body: string;
          lean_code?: string | null;
          post_type?: ForumPostType;
          tags?: string[];
          linked_lesson_slug?: string | null;
          linked_exercise_slug?: string | null;
          linked_project_id?: string | null;
          is_pinned?: boolean;
          is_closed?: boolean;
          accepted_answer_id?: string | null;
          upvotes_count?: number;
          answers_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          author_id?: string;
          title?: string;
          body?: string;
          lean_code?: string | null;
          post_type?: ForumPostType;
          tags?: string[];
          linked_lesson_slug?: string | null;
          linked_exercise_slug?: string | null;
          linked_project_id?: string | null;
          is_pinned?: boolean;
          is_closed?: boolean;
          accepted_answer_id?: string | null;
          upvotes_count?: number;
          answers_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      forum_answers: {
        Row: {
          id: string;
          post_id: string;
          author_id: string;
          body: string;
          lean_code: string | null;
          is_proof_verified: boolean;
          upvotes_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          post_id: string;
          author_id: string;
          body: string;
          lean_code?: string | null;
          is_proof_verified?: boolean;
          upvotes_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          post_id?: string;
          author_id?: string;
          body?: string;
          lean_code?: string | null;
          is_proof_verified?: boolean;
          upvotes_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      forum_votes: {
        Row: {
          id: string;
          user_id: string;
          target_type: ForumTargetType;
          target_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          target_type: ForumTargetType;
          target_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          target_type?: ForumTargetType;
          target_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      forum_reports: {
        Row: {
          id: string;
          reporter_id: string;
          target_type: ForumTargetType;
          target_id: string;
          reason: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          reporter_id: string;
          target_type: ForumTargetType;
          target_id: string;
          reason: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          reporter_id?: string;
          target_type?: ForumTargetType;
          target_id?: string;
          reason?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      projects: {
        Row: {
          id: string;
          owner_id: string;
          slug: string;
          title: string;
          summary: string;
          notes_md: string;
          visibility: ProjectVisibility;
          tags: string[];
          forked_from_id: string | null;
          is_verified: boolean;
          last_verified_engine: "lean4-kernel" | "local-fallback" | null;
          stars_count: number;
          forks_count: number;
          comments_count: number;
          files_count: number;
          declarations_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          slug: string;
          title: string;
          summary?: string;
          notes_md?: string;
          visibility?: ProjectVisibility;
          tags?: string[];
          forked_from_id?: string | null;
          is_verified?: boolean;
          last_verified_engine?: "lean4-kernel" | "local-fallback" | null;
          stars_count?: number;
          forks_count?: number;
          comments_count?: number;
          files_count?: number;
          declarations_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          slug?: string;
          title?: string;
          summary?: string;
          notes_md?: string;
          visibility?: ProjectVisibility;
          tags?: string[];
          forked_from_id?: string | null;
          is_verified?: boolean;
          last_verified_engine?: "lean4-kernel" | "local-fallback" | null;
          stars_count?: number;
          forks_count?: number;
          comments_count?: number;
          files_count?: number;
          declarations_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      project_files: {
        Row: {
          id: string;
          project_id: string;
          name: string;
          content: string;
          order_index: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          name: string;
          content?: string;
          order_index?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          name?: string;
          content?: string;
          order_index?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      project_stars: {
        Row: {
          user_id: string;
          project_id: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          project_id: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          project_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      project_comments: {
        Row: {
          id: string;
          project_id: string;
          author_id: string;
          body: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          author_id: string;
          body: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          author_id?: string;
          body?: string;
          created_at?: string;
          updated_at?: string;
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
      get_leaderboard_entries: {
        Args: {
          p_category?: string;
          p_limit?: number;
        };
        Returns: LeaderboardCategoryEntryRow[];
      };
      get_my_leaderboard_entry: {
        Args: {
          p_category: string;
          p_user_id: string;
        };
        Returns: LeaderboardCategoryEntryRow[];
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
      is_forum_admin: {
        Args: {
          p_user_id?: string;
        };
        Returns: boolean;
      };
      toggle_forum_vote: {
        Args: {
          p_target_type: ForumTargetType;
          p_target_id: string;
        };
        Returns: ForumVoteRpcRow[];
      };
      accept_forum_answer: {
        Args: {
          p_post_id: string;
          p_answer_id: string | null;
        };
        Returns: AcceptForumAnswerRpcRow[];
      };
      get_forum_feed: {
        Args: {
          p_tag?: string | null;
          p_filter?: ForumFeedFilter;
          p_search?: string | null;
          p_limit?: number;
          p_offset?: number;
          p_post_type?: ForumPostType | null;
          p_cursor_pinned?: boolean | null;
          p_cursor_score?: number | null;
          p_cursor_created_at?: string | null;
          p_cursor_id?: string | null;
        };
        Returns: ForumFeedItemRow[];
      };
      get_forum_post_by_id: {
        Args: {
          p_post_id: string;
        };
        Returns: ForumPostDetailRow[];
      };
      get_forum_answers_by_post: {
        Args: {
          p_post_id: string;
        };
        Returns: ForumAnswerDetailRow[];
      };
      get_forum_top_contributors: {
        Args: {
          p_limit?: number;
        };
        Returns: ForumContributorRow[];
      };
      can_read_project: {
        Args: {
          p_project_id: string;
        };
        Returns: boolean;
      };
      toggle_project_star: {
        Args: {
          p_project_id: string;
        };
        Returns: {
          starred: boolean;
          stars_count: number;
        }[];
      };
      fork_project: {
        Args: {
          p_source_project_id: string;
        };
        Returns: {
          id: string;
          slug: string;
        }[];
      };
      reconcile_project_files: {
        Args: {
          p_project_id: string;
          p_files: {
            id?: string;
            name: string;
            content: string;
            order_index?: number;
          }[];
        };
        Returns: boolean;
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
