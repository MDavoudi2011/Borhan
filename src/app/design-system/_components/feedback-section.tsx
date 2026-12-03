import { Callout } from "@/components/ui/callout";
import { CALLOUT_SPECIMENS } from "@/data/design-system";

export function FeedbackSection() {
  return (
    <section aria-labelledby="feedback-heading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2
          id="feedback-heading"
          className="text-[1.375rem] leading-[1.45] font-bold text-foreground sm:text-[1.625rem]"
        >
          بازخوردهای معنایی بررسی اثبات
        </h2>
        <p className="max-w-[65ch] text-sm leading-[1.8] text-muted-foreground sm:text-[0.9375rem]">
          پیام‌های روشن و کم‌تنش برای تأیید کامل اثبات، خطای عدم تطابق تاکتیک و
          راهنمای هدف بعدی.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {CALLOUT_SPECIMENS.map((item) => (
          <Callout
            key={item.id}
            tone={item.tone}
            title={item.title}
            codeSnippet={item.codeSnippet}
          >
            {item.body}
          </Callout>
        ))}
      </div>
    </section>
  );
}

