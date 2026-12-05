export type LessonNodeState =
  | "completed"
  | "current"
  | "available"
  | "jump-ahead"
  | "locked"
  | "coming-soon";

export interface RoadmapLessonItem {
  readonly id: string;
  readonly slug: string;
  readonly order: number;
  readonly title: string;
  readonly shortTitle: string;
  readonly summary: string;
  readonly isExam?: boolean;
  readonly comingSoon?: boolean;
}

export interface RoadmapUnitItem {
  readonly id: string;
  readonly order: number;
  readonly title: string;
  readonly summary: string;
  readonly comingSoon: boolean;
  readonly lessons: readonly RoadmapLessonItem[];
}
