import { Check, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@/components/ui/progress";

export function ControlsSection() {
  return (
    <section aria-labelledby="controls-heading" className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h2
          id="controls-heading"
          className="text-[1.375rem] leading-[1.45] font-bold text-foreground sm:text-[1.625rem]"
        >
          کنترل‌های پایه
        </h2>
        <p className="max-w-[65ch] text-sm leading-[1.8] text-muted-foreground sm:text-[0.9375rem]">
          تمامی کنترل‌های تعاملی با حداقل ارتفاع لمسی ۴۴ پیکسل، حاشیه‌های دقیق
          ۱ پیکسلی و تمرکز صفحه‌کلید استاندارد طراحی شده‌اند.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>دکمه‌ها</CardTitle>
            <CardDescription>
              سلسله‌مراتب اقدام‌های اصلی، ثانویه، حاشیه‌دار و خطا بدون جلوه‌های
              اضافی.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <Button>
                <Play strokeWidth={1.75} data-icon="inline-start" />
                بررسی اثبات
              </Button>
              <Button variant="success">
                <Check strokeWidth={1.75} data-icon="inline-start" />
                ادامه
              </Button>
              <Button variant="secondary">گام بعدی</Button>
              <Button variant="outline">
                <RotateCcw strokeWidth={1.75} data-icon="inline-start" />
                بازنشانی
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="ghost">انصراف</Button>
              <Button variant="destructive">حذف گام</Button>
              <Button variant="link">مشاهدهٔ قضیهٔ مرجع</Button>
              <Button disabled>
                <Check strokeWidth={1.75} data-icon="inline-start" />
                غیرفعال
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>فیلدهای ورودی و نوار پیشرفت</CardTitle>
            <CardDescription>
              پشتیبانی هم‌زمان از ورودی راست‌به‌چپ فارسی و ورودی چپ‌به‌راست کد
              تاکتیک.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="persian-input-sample"
                className="text-xs font-medium text-foreground"
              >
                جست‌وجوی قضیه (فارسی)
              </label>
              <Input
                id="persian-input-sample"
                placeholder="مثلاً: خاصیت جابه‌جایی جمع در اعداد طبیعی"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="tactic-input-sample"
                className="text-xs font-medium text-foreground"
              >
                ورودی تاکتیک Lean 4 (چپ‌به‌راست)
              </label>
              <Input
                id="tactic-input-sample"
                dir="ltr"
                className="text-left font-mono"
                defaultValue="rw [Nat.add_comm]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="invalid-input-sample"
                  className="text-xs font-medium text-destructive"
                >
                  حالت خطا
                </label>
                <Input
                  id="invalid-input-sample"
                  dir="ltr"
                  aria-invalid="true"
                  className="text-left font-mono"
                  defaultValue="exact unknown_h"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="disabled-input-sample"
                  className="text-xs font-medium text-muted-foreground"
                >
                  حالت غیرفعال
                </label>
                <Input
                  id="disabled-input-sample"
                  disabled
                  defaultValue="قفل‌شده در این گام"
                />
              </div>
            </div>

            <div className="flex flex-col gap-4 pt-1">
              <Progress value={65}>
                <ProgressLabel>پیشرفت اثبات فعلی</ProgressLabel>
                <ProgressValue />
              </Progress>
              <Progress value={100}>
                <ProgressLabel>بخش تکمیل‌شده</ProgressLabel>
                <ProgressValue />
              </Progress>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
