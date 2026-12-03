-- Update seeded daily challenge and practice exercise statements to clean Persian + standard LaTeX

update public.daily_challenges
set statement = E'فرض کنید دو عدد طبیعی $a, b \\in \\mathbb{N}$ داده شده‌اند و می‌دانیم $b = a$ برقرار است. ثابت کنید تساوی زیر برقرار است:\n\n$$0 + a = b$$'
where title = 'حذف صفر و قرینگی تساوی';

update public.practice_exercises
set statement = E'برای هر چهار عدد طبیعی $a, b, c, d \\in \\mathbb{N}$ با فرض‌های $a = b$ و $c = d$، ثابت کنید:\n\n$$a + c = b + d$$'
where slug = 'double-rewrite-sum';

update public.practice_exercises
set statement = E'برای هر دو گزارهٔ منطقی $P$ و $Q$ ثابت کنید اگر $P \\land Q$ برقرار باشد، آنگاه $Q \\land P$ نیز نتیجه می‌شود:\n\n$$P \\land Q \\to Q \\land P$$'
where slug = 'conjunction-comm-logic';

update public.practice_exercises
set statement = E'برای هر سه عدد طبیعی $a, b, c \\in \\mathbb{N}$، ثابت کنید جابه‌جایی دو جملهٔ انتهایی در جمع برقرار است:\n\n$$(a + b) + c = (a + c) + b$$'
where slug = 'nat-add-right-comm';

