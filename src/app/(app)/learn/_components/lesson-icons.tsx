import * as React from "react";
import type { LucideIcon, LucideProps } from "lucide-react";
import {
  ArrowLeftRight,
  ArrowRightLeft,
  Asterisk,
  Award,
  Binary,
  Blocks,
  BookOpen,
  Calculator,
  Compass,
  CornerDownLeft,
  Crosshair,
  Equal,
  FileCode2,
  GitBranch,
  GitFork,
  Infinity as InfinityIcon,
  Layers,
  Link2,
  Milestone,
  RefreshCw,
  Repeat,
  Scale,
  Search,
  Shapes,
  ShieldAlert,
  Sigma,
  Sparkles,
  Split,
  Trophy,
  Wand2,
} from "lucide-react";

const UNIT_ICON_MAP: Record<number, LucideIcon> = {
  0: Compass,
  1: Equal,
  2: GitBranch,
  3: Repeat,
  4: Scale,
  5: Award,
};

const LESSON_ICON_MAP: Record<string, LucideIcon> = {
  // Unit 0: Foundations
  "what-is-formal-proof": Compass,
  "types-and-values": Shapes,
  "propositions-as-types": Scale,

  // Unit 1: Equality & Rewriting
  "anatomy-of-proof": FileCode2,
  "intro-rfl-rw": Equal,
  "hypotheses-exact": Crosshair,
  "rewriting-rw": RefreshCw,
  "reverse-chain-rw": ArrowLeftRight,
  "nat-lemmas": Calculator,

  // Unit 2: Propositional Logic & Deduction
  "implication-intro": CornerDownLeft,
  "chaining-apply": Link2,
  "forall-quantifier": InfinityIcon,
  "conjunction-and": Layers,
  "disjunction-or-capstone": GitFork,

  // Unit 3: Natural Numbers & Induction
  "nat-structure-succ": Blocks,
  "nat-induction-intro": Repeat,
  "nat-induction-add": Sigma,
  "nat-induction-mul": Asterisk,

  // Unit 4: Negation, Disjunction, Biconditional & Exists
  "negation-and-contradiction": ShieldAlert,
  "disjunction-cases": Split,
  "biconditional-iff": ArrowRightLeft,
  "exists-quantifier": Search,

  // Unit 5: Structured Proofs & Capstone
  "intermediate-have": Milestone,
  "rewrite-at-and-simp": Wand2,
  "course-capstone": Trophy,
};

const FALLBACK_LESSON_ICONS: readonly LucideIcon[] = [
  BookOpen,
  Sparkles,
  Binary,
  GitBranch,
  Layers,
  Compass,
];

export interface UnitTopicIconProps extends LucideProps {
  unitOrder: number;
}

export function UnitTopicIcon({ unitOrder, ...props }: UnitTopicIconProps) {
  const Icon = UNIT_ICON_MAP[unitOrder] ?? BookOpen;
  return React.createElement(Icon, props);
}

export interface LessonTopicIconProps extends LucideProps {
  slug: string;
  order: number;
  isCapstone: boolean;
}

export function LessonTopicIcon({
  slug,
  order,
  isCapstone,
  ...props
}: LessonTopicIconProps) {
  const Icon =
    LESSON_ICON_MAP[slug] ??
    (isCapstone
      ? Award
      : FALLBACK_LESSON_ICONS[Math.abs(order) % FALLBACK_LESSON_ICONS.length]);
  return React.createElement(Icon, props);
}

