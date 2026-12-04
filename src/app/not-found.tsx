import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import { BorhanLogo } from "@/components/ui/borhan-logo";
import { Button } from "@/components/ui/button";
import { toPersianDigits } from "@/lib/format";

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-6 px-4 py-12 text-center">
      <BorhanLogo className="size-10 text-primary" />

      <div className="flex flex-col items-center gap-2">
        <span className="text-4xl font-extrabold tracking-tight text-primary sm:text-5xl">
          {toPersianDigits(404)}
        </span>
        <h1 className="text-xl leading-[1.4] font-bold text-foreground sm:text-2xl">
          صفحهٔ مورد نظر پیدا نشد
        </h1>
        <p className="max-w-[36ch] text-sm leading-[1.85] text-muted-foreground">
          نشانی واردشده وجود ندارد یا ممکن است این صفحه جابه‌جا شده باشد.
        </p>
      </div>

      <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
        <Button
          render={<Link href="/learn" />}
          nativeButton={false}
          className="w-full px-5 sm:w-auto"
        >
          <Compass aria-hidden="true" strokeWidth={1.85} />
          <span>رفتن به مسیر یادگیری</span>
        </Button>

        <Button
          variant="outline"
          render={<Link href="/" />}
          nativeButton={false}
          className="w-full px-5 sm:w-auto"
        >
          <ArrowRight aria-hidden="true" strokeWidth={1.85} />
          <span>صفحهٔ اصلی</span>
        </Button>
      </div>
    </main>
  );
}

