"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface RetryErrorCardProps {
  title?: string;
  description?: string;
  retryLabel?: string;
  backHref?: string;
  backLabel?: string;
  onRetry?: () => void;
}

export function RetryErrorCard({
  title = "ارتباط با سرور برقرار نشد",
  description = "در بارگذاری اطلاعات خطایی رخ داد. لطفاً لحظه‌ای بعد دوباره تلاش کنید.",
  retryLabel = "تلاش مجدد",
  backHref,
  backLabel = "بازگشت",
  onRetry,
}: RetryErrorCardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [retrying, setRetrying] = useState(false);

  function handleRetry(): void {
    if (onRetry) {
      onRetry();
      return;
    }
    setRetrying(true);
    startTransition(() => {
      router.refresh();
      setRetrying(false);
    });
  }

  const busy = isPending || retrying;

  return (
    <div
      role="alert"
      className="mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border border-border bg-card px-6 py-8 text-center"
    >
      <div className="flex size-11 items-center justify-center rounded-full border border-destructive-border bg-destructive-surface text-destructive">
        <AlertCircle aria-hidden="true" strokeWidth={1.85} className="size-5" />
      </div>

      <div className="flex flex-col gap-1.5">
        <h2 className="text-base font-bold text-foreground">{title}</h2>
        <p className="max-w-[34ch] text-xs leading-[1.85] text-muted-foreground sm:text-sm">
          {description}
        </p>
      </div>

      <div className="flex w-full flex-wrap items-center justify-center gap-2.5 pt-1">
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={handleRetry}
          className="gap-2 px-5"
        >
          <RotateCw
            aria-hidden="true"
            strokeWidth={1.85}
            className={busy ? "size-4 animate-spin" : "size-4"}
          />
          <span>{retryLabel}</span>
        </Button>

        {backHref ? (
          <Button
            variant="ghost"
            render={<Link href={backHref} />}
            nativeButton={false}
            className="gap-1.5 px-4 text-muted-foreground"
          >
            <ArrowRight aria-hidden="true" strokeWidth={1.85} className="size-4" />
            <span>{backLabel}</span>
          </Button>
        ) : null}
      </div>
    </div>
  );
}

