import { unit1Lesson1 } from "@/content/lessons/unit1-lesson1";
import { unit1Lesson2 } from "@/content/lessons/unit1-lesson2";
import { unit1Lesson3 } from "@/content/lessons/unit1-lesson3";
import { validateUnit, type Lesson, type Unit } from "@/engine/schema";

export const PLAYABLE_LESSONS: readonly Lesson[] = [
  unit1Lesson1,
  unit1Lesson2,
  unit1Lesson3,
];

export const CURRICULUM_UNITS: readonly Unit[] = [
  validateUnit({
    id: "unit-1",
    slug: "foundations-of-equality",
    title: "مبانی تساوی و بازنویسی",
    summary: "اولین اثبات‌ها با بازتاب، فرض‌ها و بازنویسی ساده.",
    order: 1,
    comingSoon: false,
    lessonSlugs: [
      unit1Lesson1.slug,
      unit1Lesson2.slug,
      unit1Lesson3.slug,
    ],
    upcomingLessons: [],
  }),
  validateUnit({
    id: "unit-2",
    slug: "induction-and-naturals",
    title: "استقرا و اعداد طبیعی",
    summary: "اثبات قضایای ساختاری جمع و ضرب با استقرا.",
    order: 2,
    comingSoon: true,
    lessonSlugs: [],
    upcomingLessons: [
      {
        id: "u2-l1",
        slug: "induction-basics",
        unitId: "unit-2",
        title: "استقرای ریاضی",
        shortTitle: "استقرای ریاضی",
        summary: "تقسیم اثبات به حالت پایه و گام استقرا.",
        order: 1,
        comingSoon: true,
      },
      {
        id: "u2-l2",
        slug: "nat-add-comm",
        unitId: "unit-2",
        title: "جابه‌جایی جمع",
        shortTitle: "جابه‌جایی جمع",
        summary: "اثبات a + b = b + a با ترکیب استقرا و بازنویسی.",
        order: 2,
        comingSoon: true,
      },
    ],
  }),
];
