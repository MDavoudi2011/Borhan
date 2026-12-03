"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, CheckCircle2, Clock, Zap } from "lucide-react";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { DIFFICULTY_LABELS, PRACTICE_COPY } from "@/data/practice";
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
    secondsLeft !== null ? toPersianDigits(formatCountdownHMS(secondsLeft)) : "—:—:—";

  return (
    <section
      aria-label={PRACTICE_COPY.daily.badge}
      className={cn(
        "relative overflow-hidden rounded-2xl border p-5 sm:p-6",
        completed
          ? "border-success-border bg-success-surface text-foreground"
          : "bg-math-dots border-primary-border bg-primary text-primary-foreground shadow-[3px_3px_0_0_var(--primary-border)]"
      )}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5">
            {completed ? (
              <CheckCircle2 aria-hidden="true" strokeWidth={2} className="size-4 text-success" />
            ) : (
              <Calendar aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
            )}
            <span>
              {completed
                ? `${PRACTICE_COPY.daily.badge} • ${PRACTICE_COPY.daily.completedBadge}`
                : PRACTICE_COPY.daily.badge}
            </span>
          </span>

          <span
            className={cn(
              "tabular-nums",
              completed ? "text-success-foreground/85" : "opacity-90"
            )}
          >
            {formattedDate}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <h2 className="text-lg leading-[1.4] font-bold sm:text-xl">
            <BidiText text={challenge.title} />
          </h2>
          <p
            className={cn(
              "text-xs leading-[1.8] sm:text-sm",
              completed ? "text-success-foreground/90" : "opacity-90"
            )}
          >
            <BidiText text={challenge.summary} />
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3.5 text-xs font-semibold tabular-nums">
            <span
              className={cn(
                "inline-flex items-center gap-1",
                completed ? "text-success-foreground" : ""
              )}
            >
              <Zap aria-hidden="true" strokeWidth={2} className="size-4" />
              <span>
                +{toPersianDigits(challenge.xpReward)} {PRACTICE_COPY.daily.xpUnit}
              </span>
            </span>

            <span
              className={cn(
                "rounded-md px-2 py-0.5 text-[11px]",
                completed
                  ? "bg-success/15 text-success-foreground"
                  : "bg-primary-foreground/15"
              )}
            >
              {DIFFICULTY_LABELS[challenge.difficulty]}
            </span>

            <span
              className={cn(
                "inline-flex items-center gap-1 text-[11px]",
                completed ? "text-success-foreground/80" : "opacity-85"
              )}
            >
              <Clock aria-hidden="true" strokeWidth={1.75} className="size-3.5" />
              <span>{countdownText}</span>
            </span>
          </div>

          <Button
            variant="outline"
            render={<Link href="/practice/daily" />}
            nativeButton={false}
            className={cn(
              "w-full gap-2 sm:w-auto sm:px-5",
              completed
                ? "border-success-border bg-card text-foreground hover:bg-background"
                : "border-primary-border bg-primary-foreground text-primary shadow-[2px_2px_0_0_var(--primary-border)] hover:bg-primary-foreground/90"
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
