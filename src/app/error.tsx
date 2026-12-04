"use client";

import Link from "next/link";
import { AlertCircle, RotateCcw } from "lucide-react";
import { BorhanLogo } from "@/components/ui/borhan-logo";
import { Button } from "@/components/ui/button";

export interface GlobalErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ reset }: GlobalErrorPageProps) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-6 px-4 py-12 text-center">
      <BorhanLogo className="size-10 text-primary" />

      <div className="flex size-14 items-center justify-center rounded-2xl border border-destructive-border bg-destructive-surface text-destructive">
        <AlertCircle aria-hidden="true" strokeWidth={1.9} className="size-7" />
      </div>

      <div className="flex flex-col items-center gap-2">
        <h1 className="text-xl leading-[1.4] font-bold text-foreground sm:text-2xl">
          خطایی در بارگذاری صفحه رخ داد
        </h1>
        <p className="max-w-[36ch] text-sm leading-[1.85] text-muted-foreground">
          مشکلی غیرمنتظره پیش آمد. لطفاً دوباره تلاش کنید یا به مسیر یادگیری
          بازگردید.
        </p>
      </div>

      <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
        <Button
          type="button"
          onClick={() => reset()}
          className="w-full px-5 sm:w-auto"
        >
          <RotateCcw aria-hidden="true" strokeWidth={1.85} />
          <span>تلاش مجدد</span>
        </Button>

        <Button
          variant="outline"
          render={<Link href="/learn" />}
          nativeButton={false}
          className="w-full px-5 sm:w-auto"
        >
          <span>بازگشت به مسیر یادگیری</span>
        </Button>
      </div>
    </main>
  );
}

