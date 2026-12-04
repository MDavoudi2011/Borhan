-- Phase 8: Database-Driven Curriculum (units & lessons), Strict RLS, Anti-Cheat Profile Guard & Atomic Lesson RPCs

-- 1. Curriculum Tables
create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  order_index integer not null,
  title text not null,
  summary text not null,
  coming_soon boolean not null default false,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  slug text unique not null,
  order_index integer not null,
  title text not null,
  short_title text not null,
  summary text not null,
  xp_reward integer not null default 25 check (xp_reward > 0),
  steps jsonb not null default '[]'::jsonb,
  coming_soon boolean not null default false,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_units_order
  on public.units (order_index);

create index if not exists idx_lessons_unit_order
  on public.lessons (unit_id, order_index);

-- 2. Strict Row Level Security (RLS)
alter table public.units enable row level security;
alter table public.lessons enable row level security;

drop policy if exists "Public can read published units" on public.units;
create policy "Public can read published units"
  on public.units
  for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can read published lessons" on public.lessons;
create policy "Public can read published lessons"
  on public.lessons
  for select
  to anon, authenticated
  using (is_published = true);

-- Tighten lesson_completions: clients may only SELECT their own rows; mutations go strictly through SECURITY DEFINER RPCs
drop policy if exists "Users can insert own lesson completions" on public.lesson_completions;
drop policy if exists "Users can update own lesson completions" on public.lesson_completions;

-- 3. Anti-Cheat Trigger on public.profiles: prevent direct client tampering with xp, streak, or last_active_date
create or replace function public.guard_profile_progress_fields()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.xp := 0;
      new.streak := 0;
      new.last_active_date := null;
    elsif tg_op = 'UPDATE' then
      if new.xp is distinct from old.xp
         or new.streak is distinct from old.streak
         or new.last_active_date is distinct from old.last_active_date then
        raise exception 'protected_profile_fields';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_progress_fields on public.profiles;
create trigger trg_guard_profile_progress_fields
  before insert or update on public.profiles
  for each row
  execute function public.guard_profile_progress_fields();

-- 4. Atomic, Idempotent, Cheat-Proof Lesson Completion & Guest-Sync RPCs
create or replace function public.complete_lesson(p_lesson_slug text)
returns table (
  newly_completed boolean,
  xp_awarded integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Tehran')::date;
  v_xp integer;
  v_inserted_slug text;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  select l.xp_reward into v_xp
  from public.lessons l
  join public.units u on u.id = l.unit_id
  where l.slug = p_lesson_slug
    and l.is_published = true
    and l.coming_soon = false
    and u.is_published = true
    and u.coming_soon = false;

  if v_xp is null then
    raise exception 'lesson_not_found';
  end if;

  insert into public.lesson_completions (user_id, lesson_slug)
  values (v_user_id, p_lesson_slug)
  on conflict (user_id, lesson_slug) do nothing
  returning lesson_slug into v_inserted_slug;

  if v_inserted_slug is null then
    return query select false, 0;
    return;
  end if;

  insert into public.profiles (id, xp, streak, last_active_date)
  values (v_user_id, v_xp, 1, v_today)
  on conflict (id) do update
    set xp = public.profiles.xp + v_xp,
        streak = case
          when public.profiles.last_active_date = v_today then greatest(1, public.profiles.streak)
          when public.profiles.last_active_date = (v_today - 1) then public.profiles.streak + 1
          else 1
        end,
        last_active_date = v_today,
        updated_at = now();

  return query select true, v_xp;
end;
$$;

create or replace function public.sync_guest_lessons(p_lesson_slugs text[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Tehran')::date;
  v_total_xp integer := 0;
  v_rec record;
  v_inserted_slug text;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  if p_lesson_slugs is null or array_length(p_lesson_slugs, 1) is null then
    return 0;
  end if;

  for v_rec in
    select distinct l.slug, l.xp_reward
    from public.lessons l
    join public.units u on u.id = l.unit_id
    where l.slug = any(p_lesson_slugs)
      and l.is_published = true
      and l.coming_soon = false
      and u.is_published = true
      and u.coming_soon = false
  loop
    insert into public.lesson_completions (user_id, lesson_slug)
    values (v_user_id, v_rec.slug)
    on conflict (user_id, lesson_slug) do nothing
    returning lesson_slug into v_inserted_slug;

    if v_inserted_slug is not null then
      v_total_xp := v_total_xp + v_rec.xp_reward;
    end if;
  end loop;

  if v_total_xp > 0 then
    insert into public.profiles (id, xp, streak, last_active_date)
    values (v_user_id, v_total_xp, 1, v_today)
    on conflict (id) do update
      set xp = public.profiles.xp + v_total_xp,
          streak = case
            when public.profiles.last_active_date = v_today then greatest(1, public.profiles.streak)
            when public.profiles.last_active_date = (v_today - 1) then public.profiles.streak + 1
            else 1
          end,
          last_active_date = v_today,
          updated_at = now();
  end if;

  return v_total_xp;
end;
$$;

revoke all on function public.complete_lesson(text) from public;
grant execute on function public.complete_lesson(text) to authenticated;

revoke all on function public.sync_guest_lessons(text[]) from public;
grant execute on function public.sync_guest_lessons(text[]) to authenticated;

-- 5. Seed Existing Curriculum (Unit 1 with 3 full lessons + Unit 2 with 2 upcoming lessons)
insert into public.units (slug, order_index, title, summary, coming_soon, is_published)
values
('foundations-of-equality', 1, 'مبانی تساوی و بازنویسی', 'اولین اثبات‌ها با بازتاب، فرض‌ها و بازنویسی ساده.', false, true),
('induction-and-naturals', 2, 'استقرا و اعداد طبیعی', 'اثبات قضایای ساختاری جمع و ضرب با استقرا.', true, true)
on conflict (slug) do update
  set order_index = excluded.order_index,
      title = excluded.title,
      summary = excluded.summary,
      coming_soon = excluded.coming_soon,
      is_published = excluded.is_published;

insert into public.lessons (unit_id, slug, order_index, title, short_title, summary, xp_reward, steps, coming_soon, is_published)
values
(
  (select id from public.units where slug = 'foundations-of-equality'),
  'intro-rfl-rw',
  1,
  'تساوی و بازنویسی',
  'تساوی و بازنویسی',
  'بستن تساوی‌های پایه با rfl و جایگذاری با rw.',
  25,
  $json$[
  {
    "id": "u1-l1-s1-concept-rfl",
    "title": "بازتاب در تساوی: تاکتیک rfl",
    "prompt": "وقتی دو طرف یک تساوی از نظر تعریفی یکسان باشند، `rfl` اثبات را فوراً می‌بندد.",
    "proofTitle": "نمونهٔ کاربرد rfl",
    "type": "concept",
    "body": [
      "در Lean 4، تاکتیک `rfl` بررسی می‌کند که سمت چپ و راست تساوی دقیقاً هم‌ارز باشند؛ برای نمونه در `a = a` هدف بی‌درنگ بسته می‌شود."
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "a",
          "type": "Nat"
        }
      ],
      "goal": "a = a",
      "codeLines": [
        "theorem eq_self (a : Nat) : a = a := by",
        "  rfl"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "هر زمان دو طرف تساوی به‌طور تعریفی برابر باشند (`x = x`)، از `rfl` استفاده کنید."
  },
  {
    "id": "u1-l1-s2-tactic-select-rfl",
    "title": "اولین اثبات شما با rfl",
    "prompt": "در Lean 4 مقدار `n + 0` طبق تعریف برابر `n` است. کدام تاکتیک هدف را می‌بندد؟",
    "proofTitle": "تمرین ۱: جمع با صفر",
    "hint": "دو طرف `n + 0 = n` از نظر تعریفی یکسان‌اند؛ تاکتیک بازتاب را انتخاب کنید.",
    "type": "tactic-select",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "n",
          "type": "Nat"
        }
      ],
      "goal": "n + 0 = n",
      "codeLines": [
        "theorem add_zero_self (n : Nat) : n + 0 = n := by",
        "  sorry"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "n",
          "type": "Nat"
        }
      ],
      "goal": "n + 0 = n",
      "codeLines": [
        "theorem add_zero_self (n : Nat) : n + 0 = n := by",
        "  rfl"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "opt-rfl",
        "label": "rfl",
        "feedbackFa": "درست است؛ `n + 0` طبق تعریف به `n` ساده می‌شود و `rfl` تساوی را می‌بندد."
      },
      {
        "id": "opt-intro",
        "label": "intro h",
        "feedbackFa": "`intro` برای معرفی فرض در استلزام (`→`) است؛ اینجا هدف یک تساوی ساده است."
      },
      {
        "id": "opt-rw-n",
        "label": "rw [n]",
        "feedbackFa": "`rw` به یک فرض تساوی نیاز دارد، در حالی که `n` یک عدد طبیعی (`Nat`) است."
      }
    ],
    "correctOptionId": "opt-rfl"
  },
  {
    "id": "u1-l1-s3-concept-rw",
    "title": "بازنویسی هدف با فرض: rw",
    "prompt": "با فرض `h : a = b`، تاکتیک `rw [h]` عبارت `a` را در هدف با `b` جایگزین می‌کند.",
    "proofTitle": "بازنویسی هدف با فرض h",
    "type": "concept",
    "body": [
      "تاکتیک `rfl` از فرض‌های تساوی استفاده نمی‌کند. با `rw [h]` هدف `a + 1 = b + 1` به `b + 1 = b + 1` تبدیل می‌شود و سپس بسته می‌گردد."
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "a b",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "a = b"
        }
      ],
      "goal": "b + 1 = b + 1",
      "codeLines": [
        "theorem add_one_eq (a b : Nat) (h : a = b) : a + 1 = b + 1 := by",
        "  rw [h]",
        "  rfl"
      ],
      "activeLine": 2
    },
    "takeaway": "`rw [h]` به‌صورت پیش‌فرض سمت چپ تساوی `h` را در هدف با سمت راست آن جایگزین می‌کند."
  },
  {
    "id": "u1-l1-s4-goal-predict-rw",
    "title": "پیش‌بینی هدف پس از rw [h]",
    "prompt": "با فرض `h : a = b` و هدف فعلی زیر، پس از اجرای `rw [h]` هدف جدید کدام است؟",
    "proofTitle": "تمرین ۲: اثر بازنویسی روی هدف",
    "hint": "`rw [h]` سمت چپ فرض `h : a = b` یعنی `a` را در هدف با `b` عوض می‌کند.",
    "type": "goal-predict",
    "appliedTactic": "rw [h]",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "a b c",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "a = b"
        }
      ],
      "goal": "a + c = b + c",
      "codeLines": [
        "theorem add_right_eq (a b c : Nat) (h : a = b) : a + c = b + c := by",
        "  rw [h]"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "a b c",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "a = b"
        }
      ],
      "goal": "b + c = b + c",
      "codeLines": [
        "theorem add_right_eq (a b c : Nat) (h : a = b) : a + c = b + c := by",
        "  rw [h]"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "goal-b-plus-c",
        "label": "⊢ b + c = b + c",
        "feedbackFa": "درست است؛ `rw [h]` مقدار `a` را در هدف با `b` جایگزین می‌کند."
      },
      {
        "id": "goal-a-plus-c",
        "label": "⊢ a + c = a + c",
        "feedbackFa": "`rw [h]` از چپ به راست بازنویسی می‌کند؛ برای تبدیل `b` به `a` باید `rw [← h]` نوشت."
      },
      {
        "id": "goal-a-eq-b",
        "label": "⊢ a = b",
        "feedbackFa": "`rw [h]` فقط `a` را جایگزین می‌کند و `+ c` را از دو طرف حذف نمی‌کند."
      }
    ],
    "correctOptionId": "goal-b-plus-c"
  },
  {
    "id": "u1-l1-s5-fill-blank-chain",
    "title": "تکمیل زنجیرهٔ تساوی",
    "prompt": "پس از `rw [h1]` هدف اکنون `⊢ b = c` است. جای خالی را برای بستن اثبات کامل کنید.",
    "proofTitle": "تمرین ۳: خاصیت تعدی تساوی",
    "hint": "کدام فرض در کادر وضعیت تساوی میان `b` و `c` را بیان می‌کند؟",
    "type": "fill-blank",
    "templatePrefix": "rw [",
    "templateSuffix": "]",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "a b c",
          "type": "Nat"
        },
        {
          "name": "h1",
          "type": "a = b"
        },
        {
          "name": "h2",
          "type": "b = c"
        }
      ],
      "goal": "b = c",
      "codeLines": [
        "theorem eq_chain (a b c : Nat) (h1 : a = b) (h2 : b = c) : a = c := by",
        "  rw [h1]",
        "  rw [___]"
      ],
      "activeLine": 3
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "a b c",
          "type": "Nat"
        },
        {
          "name": "h1",
          "type": "a = b"
        },
        {
          "name": "h2",
          "type": "b = c"
        }
      ],
      "goal": "c = c",
      "codeLines": [
        "theorem eq_chain (a b c : Nat) (h1 : a = b) (h2 : b = c) : a = c := by",
        "  rw [h1]",
        "  rw [h2]"
      ],
      "activeLine": 3,
      "accomplished": true
    },
    "options": [
      {
        "id": "tok-h2",
        "label": "h2",
        "feedbackFa": "درست است؛ `rw [h2]` مقدار `b` را با `c` جایگزین کرده و `c = c` را می‌بندد."
      },
      {
        "id": "tok-h1",
        "label": "h1",
        "feedbackFa": "`a` در هدف `b = c` وجود ندارد، پس `rw [h1]` الگویی پیدا نمی‌کند."
      },
      {
        "id": "tok-rfl",
        "label": "rfl",
        "feedbackFa": "`rfl` یک تاکتیک است، نه فرض تساوی؛ داخل `rw [...]` باید نام فرض بیاید."
      },
      {
        "id": "tok-c",
        "label": "c",
        "feedbackFa": "`c` از نوع `Nat` است و بیانگر تساوی نیست؛ به فرض `h2 : b = c` نیاز داریم."
      }
    ],
    "correctOptionId": "tok-h2"
  }
]$json$::jsonb,
  false,
  true
),
(
  (select id from public.units where slug = 'foundations-of-equality'),
  'intro-and-exact',
  2,
  'فرض‌ها و استلزام',
  'فرض‌ها و استلزام',
  'ورود فرض‌ها به محیط اثبات و استفادهٔ مستقیم از آن‌ها.',
  25,
  $json$[
  {
    "id": "u1-l2-s1-concept-intro",
    "title": "ورود فرض در استلزام: تاکتیک intro",
    "prompt": "وقتی هدف به‌شکل استلزام `P → Q` باشد، تاکتیک `intro h` گزارهٔ `P` را به‌عنوان فرض وارد می‌کند.",
    "proofTitle": "نمونهٔ کاربرد intro و exact",
    "type": "concept",
    "body": [
      "با اجرای `intro h`، فرض `h : P` به فهرست فرض‌ها افزوده می‌شود و هدف جدید تنها بخش دوم استلزام یعنی `Q` خواهد بود."
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "P",
          "type": "Prop"
        },
        {
          "name": "h",
          "type": "P"
        }
      ],
      "goal": "P",
      "codeLines": [
        "theorem id_prop (P : Prop) : P → P := by",
        "  intro h",
        "  exact h"
      ],
      "activeLine": 2
    },
    "takeaway": "برای شکستن هدفِ استلزامی `P → Q`، ابتدا با `intro h` فرض را وارد کنید."
  },
  {
    "id": "u1-l2-s2-goal-predict-intro",
    "title": "پیش‌بینی هدف پس از intro hp",
    "prompt": "هدف فعلی `P → Q → P` است. پس از اجرای یک بار `intro hp`، هدف جدید کدام خواهد بود؟",
    "proofTitle": "تمرین ۱: استلزام تودرتو",
    "hint": "استلزام در Lean 4 از راست پرانتزگذاری می‌شود: `P → (Q → P)`.",
    "type": "goal-predict",
    "appliedTactic": "intro hp",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        }
      ],
      "goal": "P → Q → P",
      "codeLines": [
        "theorem const_prop (P Q : Prop) : P → Q → P := by",
        "  intro hp"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "hp",
          "type": "P"
        }
      ],
      "goal": "Q → P",
      "codeLines": [
        "theorem const_prop (P Q : Prop) : P → Q → P := by",
        "  intro hp"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "goal-q-imp-p",
        "label": "⊢ Q → P",
        "feedbackFa": "درست است؛ `intro hp` فرض `hp : P` را وارد می‌کند و باقی استلزام یعنی `Q → P` هدف جدید می‌شود."
      },
      {
        "id": "goal-p-only",
        "label": "⊢ P",
        "feedbackFa": "اجرای یک بار `intro hp` فقط فرض اول (`P`) را وارد می‌کند و فرض `Q` هنوز باقی است."
      },
      {
        "id": "goal-p-imp-q",
        "label": "⊢ P → Q",
        "feedbackFa": "جهت استلزام تغییری نمی‌کند؛ پس از برداشتن `P` از ابتدا، عبارت `Q → P` باقی می‌ماند."
      }
    ],
    "correctOptionId": "goal-q-imp-p"
  },
  {
    "id": "u1-l2-s3-tactic-select-exact",
    "title": "بستن هدف با فرض دقیق: exact",
    "prompt": "اکنون هر دو فرض `hp : P` و `hq : Q` در اختیار ماست و هدف `⊢ P` است. کدام تاکتیک اثبات را کامل می‌کند؟",
    "proofTitle": "تمرین ۲: انتخاب فرض منطبق با هدف",
    "hint": "ببینید کدام فرض دقیقاً هم‌نوع با هدف `⊢ P` است.",
    "type": "tactic-select",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "hp",
          "type": "P"
        },
        {
          "name": "hq",
          "type": "Q"
        }
      ],
      "goal": "P",
      "codeLines": [
        "theorem const_prop (P Q : Prop) : P → Q → P := by",
        "  intro hp hq",
        "  sorry"
      ],
      "activeLine": 3
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "hp",
          "type": "P"
        },
        {
          "name": "hq",
          "type": "Q"
        }
      ],
      "goal": "P",
      "codeLines": [
        "theorem const_prop (P Q : Prop) : P → Q → P := by",
        "  intro hp hq",
        "  exact hp"
      ],
      "activeLine": 3,
      "accomplished": true
    },
    "options": [
      {
        "id": "opt-exact-hp",
        "label": "exact hp",
        "feedbackFa": "درست است؛ فرض `hp` دقیقاً گواهی برای `P` است و هدف را می‌بندد."
      },
      {
        "id": "opt-exact-hq",
        "label": "exact hq",
        "feedbackFa": "نوع فرض `hq` برابر `Q` است، در حالی که هدف فعلی `P` است."
      },
      {
        "id": "opt-rfl",
        "label": "rfl",
        "feedbackFa": "`rfl` تنها برای تساوی (`=`) کار می‌کند و گزارهٔ کلی `P` را ثابت نمی‌کند."
      }
    ],
    "correctOptionId": "opt-exact-hp"
  },
  {
    "id": "u1-l2-s4-fill-blank-apply",
    "title": "استفاده از فرض استلزام با exact",
    "prompt": "فرض `h : P → Q` مانند تابعی است که با گرفتن `hp : P`، گزارهٔ `Q` را می‌سازد. جای خالی را کامل کنید.",
    "proofTitle": "تمرین ۳: اعمال استلزام روی فرض",
    "hint": "در Lean 4 اعمال تابع `f` بر ورودی `x` به‌شکل `f x` نوشته می‌شود.",
    "type": "fill-blank",
    "templatePrefix": "exact ",
    "templateSuffix": "",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "h",
          "type": "P → Q"
        },
        {
          "name": "hp",
          "type": "P"
        }
      ],
      "goal": "Q",
      "codeLines": [
        "theorem apply_imp (P Q : Prop) (h : P → Q) (hp : P) : Q := by",
        "  exact ___"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "h",
          "type": "P → Q"
        },
        {
          "name": "hp",
          "type": "P"
        }
      ],
      "goal": "Q",
      "codeLines": [
        "theorem apply_imp (P Q : Prop) (h : P → Q) (hp : P) : Q := by",
        "  exact h hp"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "tok-h-hp",
        "label": "h hp",
        "feedbackFa": "عالی است؛ اعمال تابعِ استلزام `h` روی `hp` دقیقاً گواهی از نوع `Q` تولید می‌کند."
      },
      {
        "id": "tok-h",
        "label": "h",
        "feedbackFa": "نوع `h` برابر `P → Q` است؛ برای رسیدن به `Q` باید ورودی `hp` را به آن بدهیم."
      },
      {
        "id": "tok-hp",
        "label": "hp",
        "feedbackFa": "نوع `hp` برابر `P` است و مستقیماً با هدف `Q` تطابق ندارد."
      },
      {
        "id": "tok-hp-h",
        "label": "hp h",
        "feedbackFa": "`hp` یک تابع نیست؛ ابتدا باید تابع `h : P → Q` و سپس ورودی آن `hp` نوشته شود."
      }
    ],
    "correctOptionId": "tok-h-hp"
  }
]$json$::jsonb,
  false,
  true
),
(
  (select id from public.units where slug = 'foundations-of-equality'),
  'rw-nat-lemmas',
  3,
  'لم‌های جمع با صفر',
  'لم‌های جمع با صفر',
  'ساده‌سازی عبارت‌ها با لم‌های آمادهٔ اعداد طبیعی.',
  25,
  $json$[
  {
    "id": "u1-l3-s1-concept-lemmas",
    "title": "چرا گاهی rfl برای صفر کافی نیست؟",
    "prompt": "در Lean 4 تساوی `n + 0 = n` تعریفی است، اما `0 + n = n` نیازمند لم آمادهٔ `Nat.zero_add` است.",
    "proofTitle": "حذف صفر از سمت چپ جمع",
    "type": "concept",
    "body": [
      "تاکتیک `rw` علاوه بر فرض‌های محلی، می‌تواند از قضایای کتابخانهٔ استاندارد مانند `Nat.zero_add` و `Nat.add_zero` برای ساده‌سازی هدف استفاده کند."
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "n",
          "type": "Nat"
        }
      ],
      "goal": "0 + n = n",
      "codeLines": [
        "theorem zero_add_self (n : Nat) : 0 + n = n := by",
        "  rw [Nat.zero_add]"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "برای `0 + n` از `Nat.zero_add` و برای `n + 0` از `Nat.add_zero` استفاده کنید."
  },
  {
    "id": "u1-l3-s2-tactic-select-zero-add",
    "title": "انتخاب لم درست برای ساده‌سازی هدف",
    "prompt": "می‌خواهیم هدف `⊢ 0 + a = b` را به `⊢ a = b` تبدیل کنیم تا سپس با `exact h` بسته شود. کدام دستور درست است؟",
    "proofTitle": "تمرین ۱: حذف صفر پیش از exact",
    "hint": "به ترتیب قرارگیری صفر در عبارت `0 + a` دقت کنید: اول `zero` و بعد `add`.",
    "type": "tactic-select",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "a b",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "a = b"
        }
      ],
      "goal": "0 + a = b",
      "codeLines": [
        "theorem zero_add_eq (a b : Nat) (h : a = b) : 0 + a = b := by",
        "  sorry",
        "  exact h"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "a b",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "a = b"
        }
      ],
      "goal": "a = b",
      "codeLines": [
        "theorem zero_add_eq (a b : Nat) (h : a = b) : 0 + a = b := by",
        "  rw [Nat.zero_add]",
        "  exact h"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "opt-zero-add",
        "label": "rw [Nat.zero_add]",
        "feedbackFa": "درست است؛ لم `Nat.zero_add` عبارت `0 + a` را به `a` ساده می‌کند."
      },
      {
        "id": "opt-add-zero",
        "label": "rw [Nat.add_zero]",
        "feedbackFa": "لم `Nat.add_zero` الگوی `a + 0` را بازنویسی می‌کند، اما اینجا صفر در سمت چپ (`0 + a`) است."
      },
      {
        "id": "opt-rfl",
        "label": "rfl",
        "feedbackFa": "`0 + a` با `b` یکسان نیست و علاوه بر این، `0 + a` به‌طور تعریفی ساده نمی‌شود."
      }
    ],
    "correctOptionId": "opt-zero-add"
  },
  {
    "id": "u1-l3-s3-goal-predict-add-zero",
    "title": "پیش‌بینی هدف پس از rw [Nat.add_zero]",
    "prompt": "اگر روی هدف `⊢ (a + 0) + b = a + b` دستور `rw [Nat.add_zero]` را اجرا کنیم، هدف جدید چیست؟",
    "proofTitle": "تمرین ۲: بازنویسی درون زیرعبارت",
    "hint": "`Nat.add_zero` فقط بخش `(a + 0)` را به `a` تغییر می‌دهد.",
    "type": "goal-predict",
    "appliedTactic": "rw [Nat.add_zero]",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "a b",
          "type": "Nat"
        }
      ],
      "goal": "(a + 0) + b = a + b",
      "codeLines": [
        "theorem add_zero_inner (a b : Nat) : (a + 0) + b = a + b := by",
        "  rw [Nat.add_zero]"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "a b",
          "type": "Nat"
        }
      ],
      "goal": "a + b = a + b",
      "codeLines": [
        "theorem add_zero_inner (a b : Nat) : (a + 0) + b = a + b := by",
        "  rw [Nat.add_zero]"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "goal-ab-eq-ab",
        "label": "⊢ a + b = a + b",
        "feedbackFa": "دقیقاً؛ `Nat.add_zero` زیرعبارت `a + 0` را به `a` تبدیل می‌کند و دو طرف برابر می‌شوند."
      },
      {
        "id": "goal-0b-eq-ab",
        "label": "⊢ 0 + b = a + b",
        "feedbackFa": "لم `Nat.add_zero` صفر را حذف می‌کند و خود متغیر `a` را نگه می‌دارد."
      },
      {
        "id": "goal-a-eq-a",
        "label": "⊢ a = a",
        "feedbackFa": "بازنویسی فقط روی الگوی `a + 0` اثر می‌گذارد و بخش `+ b` را حذف نمی‌کند."
      }
    ],
    "correctOptionId": "goal-ab-eq-ab"
  },
  {
    "id": "u1-l3-s4-fill-blank-chain-lemmas",
    "title": "ترکیب دو لم در یک دستور rw",
    "prompt": "در `rw [...]` می‌توان چند لم را پشت‌سرهم نوشت. پس از `Nat.zero_add`، لم دوم را برای بستن `0 + n = n + 0` انتخاب کنید.",
    "proofTitle": "تمرین ۳: ساده‌سازی دو طرف تساوی",
    "hint": "سمت راست تساوی به‌شکل `n + 0` است؛ کدام لم این الگو را ساده می‌کند؟",
    "type": "fill-blank",
    "templatePrefix": "rw [Nat.zero_add, ",
    "templateSuffix": "]",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "n",
          "type": "Nat"
        }
      ],
      "goal": "0 + n = n + 0",
      "codeLines": [
        "theorem zero_add_eq_add_zero (n : Nat) : 0 + n = n + 0 := by",
        "  rw [Nat.zero_add, ___]"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "n",
          "type": "Nat"
        }
      ],
      "goal": "n = n",
      "codeLines": [
        "theorem zero_add_eq_add_zero (n : Nat) : 0 + n = n + 0 := by",
        "  rw [Nat.zero_add, Nat.add_zero]"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "tok-add-zero",
        "label": "Nat.add_zero",
        "feedbackFa": "آفرین؛ `Nat.zero_add` سمت چپ و `Nat.add_zero` سمت راست را به `n` تبدیل کرده و اثبات را کامل می‌کنند."
      },
      {
        "id": "tok-zero-add",
        "label": "Nat.zero_add",
        "feedbackFa": "پس از اولین بازنویسی دیگر الگوی `0 + n` وجود ندارد؛ سمت راست به‌شکل `n + 0` است."
      },
      {
        "id": "tok-rfl",
        "label": "rfl",
        "feedbackFa": "`rfl` یک تاکتیک مستقل است و نمی‌توان آن را داخل فهرست لم‌های `rw [...]` نوشت."
      },
      {
        "id": "tok-n",
        "label": "n",
        "feedbackFa": "`n` یک متغیر از نوع `Nat` است، نه یک لمِ تساوی برای بازنویسی."
      }
    ],
    "correctOptionId": "tok-add-zero"
  }
]$json$::jsonb,
  false,
  true
),
(
  (select id from public.units where slug = 'induction-and-naturals'),
  'induction-basics',
  1,
  'استقرای ریاضی',
  'استقرای ریاضی',
  'تقسیم اثبات به حالت پایه و گام استقرا.',
  25,
  '[]'::jsonb,
  true,
  true
),
(
  (select id from public.units where slug = 'induction-and-naturals'),
  'nat-add-comm',
  2,
  'جابه‌جایی جمع',
  'جابه‌جایی جمع',
  'اثبات a + b = b + a با ترکیب استقرا و بازنویسی.',
  25,
  '[]'::jsonb,
  true,
  true
)
on conflict (slug) do update
  set unit_id = excluded.unit_id,
      order_index = excluded.order_index,
      title = excluded.title,
      short_title = excluded.short_title,
      summary = excluded.summary,
      xp_reward = excluded.xp_reward,
      steps = excluded.steps,
      coming_soon = excluded.coming_soon,
      is_published = excluded.is_published;
