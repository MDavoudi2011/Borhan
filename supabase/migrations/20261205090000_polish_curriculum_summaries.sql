-- Balance all 6 unit summaries and all 31 lesson summaries to clean single-line lengths (no orphan wraps).
-- Transaction-safe atomic update migration (zero downtime, zero destructive deletes).

begin;

-- 1. Update unit summaries (Units 0-5)
update public.units as u
set summary = v.summary
from (
  values
    ('unit-0', 'آشنایی از صفر با اثبات صوری، نوع‌ها و خواندن گزاره‌ها.'),
    ('unit-1', 'ساختار قضیه، تساوی بدیهی و بازنویسی گام‌به‌گام.'),
    ('unit-2', 'استلزام، سور عمومی و ترکیب‌های «و» و «یا» در اثبات.'),
    ('unit-3', 'اثبات قضایای جمع و ضرب روی اعداد طبیعی با استقرا.'),
    ('unit-4', 'نقیض، تناقض، تحلیل حالت، هم‌ارزی دوجهتی و سور وجودی.'),
    ('unit-5', 'گام‌های میانی با have، بازنویسی در فرض و ساده‌سازی simp.')
) as v(slug, summary)
where u.slug = v.slug;

-- 2. Update all 31 published lesson & exam summaries
update public.lessons as l
set summary = v.summary
from (
  values
    -- Unit 0
    ('what-is-formal-proof', 'تفاوت اثبات کاغذی و صوری و نقش داور ریاضی Lean 4.'),
    ('types-and-values', 'درک نوع‌ها، نماد دونقطه (:) و پیکان تابع (→).'),
    ('propositions-as-types', 'آشنایی با گزاره‌ها، فرض‌ها و خواندن علامت هدف (⊢).'),
    ('unit-0-exam', 'مرور مفاهیم پایهٔ Lean 4 و دو اثبات کوتاه پایانی.'),

    -- Unit 1
    ('anatomy-of-proof', 'شناخت ساختار قضیه، فرض‌ها و هدف در محیط اثبات.'),
    ('intro-rfl-rw', 'درک بازتاب (rfl)، کاربرد آن و نوشتن اولین اثبات.'),
    ('hypotheses-exact', 'بستن مستقیم هدف با فرض‌ها توسط exact و assumption.'),
    ('rewriting-rw', 'جایگذاری تساوی‌ها در هدف با تاکتیک rw.'),
    ('reverse-chain-rw', 'بازنویسی معکوس با ←، زنجیره‌سازی و قرینگی symm.'),
    ('nat-lemmas', 'کاربرد لم‌های جمع و ضرب اعداد طبیعی در rw.'),
    ('unit-1-exam', 'جمع‌بندی تساوی، بازنویسی و لم‌های اعداد طبیعی.'),

    -- Unit 2
    ('implication-intro', 'آشنایی با استلزام (→) و وارد کردن فرض با intro.'),
    ('chaining-apply', 'حرکت روبه‌عقب از هدف با apply در استنتاج زنجیره‌ای.'),
    ('forall-quantifier', 'معرفی متغیرهای دلخواه در سور عمومی (∀) با intro.'),
    ('conjunction-and', 'ساختن عطف با constructor و باز کردن آن با rcases.'),
    ('disjunction-or-capstone', 'اثبات فصل منطقی با left و right و تمرین جمع‌بندی.'),
    ('unit-2-exam', 'جمع‌بندی استلزام، سور عمومی، عطف و فصل منطقی.'),

    -- Unit 3
    ('nat-structure-succ', 'آشنایی با 0، Nat.succ و تعریف بازگشتی جمع.'),
    ('nat-induction-intro', 'حالت پایه و گام استقرا برای اثبات 0 + n = n.'),
    ('nat-induction-add', 'اثبات شرکت‌پذیری و جابه‌جایی جمع با استقرا.'),
    ('nat-induction-mul', 'ترکیب induction و لم‌های ضرب برای 0 * n و 1 * n.'),
    ('unit-3-exam', 'مرور اعداد طبیعی و دو اثبات استقرایی پایانی.'),

    -- Unit 4
    ('negation-and-contradiction', 'درک ¬P به‌صورت P → False و تاکتیک‌های exfalso و contradiction.'),
    ('disjunction-cases', 'تحلیل حالت فرض P ∨ Q با rcases h with hp | hq.'),
    ('biconditional-iff', 'ساختن و باز کردن هم‌ارزی P ↔ Q با constructor و rcases.'),
    ('exists-quantifier', 'معرفی شاهد با use و استخراج آن با rcases.'),
    ('unit-4-exam', 'جمع‌بندی نقیض، تحلیل حالت، دوجهتی و سور وجودی.'),

    -- Unit 5
    ('intermediate-have', 'ساخت لم‌های میانی خوانا با have خطی و بلوکی.'),
    ('rewrite-at-and-simp', 'بازنویسی درون فرض با at h و ساده‌سازی با simp.'),
    ('course-capstone', 'ترکیب تمام تاکتیک‌های دوره در اثبات‌های چندمرحله‌ای.'),
    ('unit-5-exam', 'مرور تاکتیک‌های پیشرفته و سه اثبات نهایی دوره.')
) as v(slug, summary)
where l.slug = v.slug;

commit;
