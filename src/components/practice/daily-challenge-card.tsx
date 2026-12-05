"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, CheckCircle2, Clock, Target } from "lucide-react";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { XpAmount } from "@/components/ui/xp-amount";
import { PRACTICE_COPY } from "@/data/practice";
import type { DailyChallengeItem } from "@/engine/practice-schema";
import {
  formatCountdownHMS,
  formatPersianDate,
  getSecondsUntilTehranMidnight,
} from "@/lib/date";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface DailyChallengeCardProps {
  challenge: DailyChallengeItem | null;
  completed: boolean;
}

export function DailyChallengeCard({
  challenge,
  completed,
}: DailyChallengeCardProps) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    const initialTick = window.setTimeout(() => {
      setSecondsLeft(getSecondsUntilTehranMidnight());
    }, 0);
    const interval = window.setInterval(() => {
      setSecondsLeft(getSecondsUntilTehranMidnight());
    }, 1000);

    return () => {
      window.clearTimeout(initialTick);
      window.clearInterval(interval);
    };
  }, []);

  if (!challenge) {
    return (
      <section className="flex flex-col gap-2 rounded-2xl border border-dashed border-border bg-card p-5">
        <span className="text-xs font-semibold text-primary">
          {PRACTICE_COPY.daily.badge}
        </span>
        <h2 className="text-base font-bold text-foreground">
          {PRACTICE_COPY.daily.emptyTitle}
        </h2>
        <p className="text-xs leading-[1.8] text-muted-foreground sm:text-sm">
          {PRACTICE_COPY.daily.emptyDescription}
        </p>
      </section>
    );
  }

  const formattedDate = formatPersianDate(challenge.challengeDate);
  const countdownText =
    secondsLeft !== null
      ? toPersianDigits(formatCountdownHMS(secondsLeft))
      : "—:—:—";

  const xpPillClasses = completed
    ? "bg-success/15 text-success-foreground"
    : "bg-primary-foreground/15 text-primary-foreground";

  return (
    <section
      aria-label={PRACTICE_COPY.daily.badge}
      className={cn(
        "relative overflow-hidden rounded-2xl border p-5 sm:p-6",
        completed
          ? "border-success-border bg-success-surface text-foreground"
          : "bg-math-dots border-primary-border bg-primary text-primary-foreground shadow-[0_4px_0_0_var(--primary-border)]"
      )}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5">
            {completed ? (
              <CheckCircle2
                aria-hidden="true"
                strokeWidth={2}
                className="size-4 shrink-0 text-success"
              />
            ) : (
              <Target
                aria-hidden="true"
                strokeWidth={2}
                className="size-3.5 shrink-0"
              />
            )}
            <span>
              {completed
                ? `${PRACTICE_COPY.daily.badge} • ${PRACTICE_COPY.daily.completedBadge}`
                : PRACTICE_COPY.daily.badge}
            </span>
          </span>

          <div
            className={cn(
              "flex items-center gap-3 font-sans text-xs font-medium",
              completed ? "text-success-foreground/85" : "opacity-90"
            )}
          >
            <span className="inline-flex items-center gap-1.5">
              <Calendar
                aria-hidden="true"
                strokeWidth={1.85}
                className="size-3.5 shrink-0"
              />
              <span>{formattedDate}</span>
            </span>

            <span
              aria-hidden="true"
              className="h-3 w-px bg-current opacity-25"
            />

            <span className="inline-flex items-center gap-1.5">
              <Clock
                aria-hidden="true"
                strokeWidth={1.85}
                className="size-3.5 shrink-0"
              />
              <span
                dir="ltr"
                className="inline-block min-w-[52px] text-center font-sans [unicode-bidi:isolate]"
              >
                {countdownText}
              </span>
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <h2 className="min-w-0 text-xl leading-[1.35] font-bold sm:text-2xl">
            <BidiText text={challenge.title} />
          </h2>

          <XpAmount
            amount={challenge.xpReward}
            className={cn(
              "shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold sm:hidden",
              xpPillClasses
            )}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-current/15 pt-4">
          <XpAmount
            amount={challenge.xpReward}
            showUnit
            unitLabel={PRACTICE_COPY.daily.xpUnit}
            className={cn(
              "hidden rounded-lg px-2.5 py-1 text-xs font-bold sm:inline-flex",
              xpPillClasses
            )}
          />

          <Button
            variant="outline"
            render={<Link href="/practice/daily" />}
            nativeButton={false}
            className={cn(
              "w-full gap-2 sm:w-auto sm:px-5",
              completed
                ? "border-success-border bg-card text-foreground hover:bg-background"
                : "border-primary-border bg-primary-foreground text-primary shadow-[0_2px_0_0_var(--primary-border)] hover:bg-primary-foreground/92"
            )}
          >
            <span>
              {completed
                ? PRACTICE_COPY.daily.reviewCta
                : PRACTICE_COPY.daily.startCta}
            </span>
            <ArrowLeft aria-hidden="true" strokeWidth={2} className="size-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}
