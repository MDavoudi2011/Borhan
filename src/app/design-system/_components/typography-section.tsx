import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InlineCode } from "@/components/ui/proof-block";
import { Separator } from "@/components/ui/separator";
import { TYPOGRAPHY_SPECIMENS } from "@/data/design-system";
import { cn } from "@/lib/utils";

export function TypographySection() {
  return (
    <section aria-labelledby="typography-heading" className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h2
          id="typography-heading"
          className="text-[1.375rem] leading-[1.45] font-bold text-foreground sm:text-[1.625rem]"
        >
          تایپوگرافی فارسی و تک‌عرض
        </h2>
        <p className="max-w-[65ch] text-sm leading-[1.8] text-muted-foreground sm:text-[0.9375rem]">
          ترکیب فونت <InlineCode>Vazirmatn</InlineCode> برای متن فارسی با فونت{" "}
          <InlineCode>JetBrains Mono</InlineCode> برای نمادها و کدهای صوری Lean 4.
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-6">
          {TYPOGRAPHY_SPECIMENS.map((item, index) => (
            <div key={item.id} className="flex flex-col gap-2.5">
              {index > 0 ? <Separator className="mb-3" /> : null}
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {item.roleFa}
                </span>
                <span
                  dir="ltr"
                  className="font-mono text-xs text-muted-foreground"
                >
                  {item.specLtr}
                </span>
              </div>
              <p className={cn("text-foreground", item.className)}>
                {item.sampleFa}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>آزمون ایزوله‌سازی کد چپ‌به‌راست در متن فارسی</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="max-w-[65ch] text-[0.9375rem] leading-[1.9] text-foreground sm:text-base">
            فرض کنید <InlineCode>h : a = b</InlineCode> در فهرست فرض‌ها وجود
            داشته باشد و هدف جاری به‌صورت{" "}
            <InlineCode>⊢ a + 0 = b</InlineCode> نمایش داده شود. با اجرای
            تاکتیک <InlineCode>rw [Nat.add_zero]</InlineCode> سمت چپ تساوی
            ساده می‌شود و سپس <InlineCode>exact h</InlineCode> اثبات را به
            پایان می‌رساند.
          </p>
          <p className="max-w-[65ch] text-sm leading-[1.85] text-muted-foreground">
            در گزاره‌های دارای سور مانند{" "}
            <InlineCode>∀ n : Nat, n + 0 = n</InlineCode> یا استلزام{" "}
            <InlineCode>(P → Q) → P → Q</InlineCode> جهت‌گیری نمادها و پرانتزها
            بدون برهم‌زدن جریان خوانش راست‌به‌چپ حفظ می‌شود.
          </p>
        </CardContent>
      </Card>
    </section>
  );
}

