import { COLOR_GROUPS } from "@/data/design-system";
import { cn } from "@/lib/utils";

export function ColorPaletteSection() {
  return (
    <section aria-labelledby="colors-heading" className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h2
          id="colors-heading"
          className="text-[1.375rem] leading-[1.45] font-bold text-foreground sm:text-[1.625rem]"
        >
          سامانهٔ رنگ و توکن‌های معنایی
        </h2>
        <p className="max-w-[65ch] text-sm leading-[1.8] text-muted-foreground sm:text-[0.9375rem]">
          تمامی رنگ‌ها از طریق متغیرهای معنایی CSS تعریف شده‌اند و به‌صورت خودکار
          میان حالت روشن و تیره تطبیق می‌یابند.
        </p>
      </div>

      <div className="flex flex-col gap-8">
        {COLOR_GROUPS.map((group) => (
          <div key={group.id} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h3 className="text-base font-semibold text-foreground sm:text-lg">
                {group.titleFa}
              </h3>
              <p className="max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
                {group.descriptionFa}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {group.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5"
                >
                  <div
                    aria-hidden="true"
                    className={cn("h-14 w-full rounded-lg", item.swatchClassName)}
                  />
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-semibold text-foreground">
                      {item.nameFa}
                    </span>
                    <code
                      dir="ltr"
                      className="w-fit font-mono text-xs text-muted-foreground"
                    >
                      {item.token}
                    </code>
                    <p className="pt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {item.usageFa}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

