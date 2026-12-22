"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CheckCircle2, Pause, Play } from "lucide-react";
import { HeroProofCodePane } from "@/components/landing/hero-proof-code-pane";
import { BidiText } from "@/components/ui/bidi-text";
import { HERO_ANIMATION_FRAMES, HERO_PROOF_COPY } from "@/data/landing";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

const STEP_INTERVAL_MS = 2800;

function subscribeReducedMotion(onChange: () => void): () => void {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getServerReducedMotion(): boolean {
  return false;
}

export function HeroProofAnimation() {
  const [frameIndex, setFrameIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getServerReducedMotion
  );
  const paused = reducedMotion || userPaused;

  useEffect(() => {
    if (paused) return;

    let timer: number | undefined;

    function schedule(): void {
      if (document.hidden) return;
      timer = window.setTimeout(() => {
        setFrameIndex((prev) => (prev + 1) % HERO_ANIMATION_FRAMES.length);
      }, STEP_INTERVAL_MS);
    }

    function handleVisibilityChange(): void {
      if (timer !== undefined) {
        window.clearTimeout(timer);
        timer = undefined;
      }
      schedule();
    }

    schedule();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [frameIndex, paused]);

  const frame = HERO_ANIMATION_FRAMES[frameIndex];

  return (
    <div
      className={cn(
        "w-full min-w-0 max-w-full overflow-hidden rounded-2xl border bg-card transition-colors duration-300",
        frame.verified ? "border-success-border" : "border-border"
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className={cn(
              "size-2 shrink-0 rounded-full transition-colors duration-300",
              frame.verified ? "bg-success" : "bg-primary"
            )}
          />
          <span className="truncate text-xs font-semibold text-foreground">
            <BidiText text={frame.stepTitle} />
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <span className="text-xs font-medium text-muted-foreground">
            گام {toPersianDigits(frame.stepOrder)} از{" "}
            {toPersianDigits(HERO_ANIMATION_FRAMES.length)}
          </span>
          {!reducedMotion ? (
            <button
              type="button"
              onClick={() => setUserPaused((prev) => !prev)}
              aria-label={userPaused ? "ادامه پخش" : "توقف پخش"}
              aria-pressed={userPaused}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              {userPaused ? (
                <Play aria-hidden="true" className="size-4" />
              ) : (
                <Pause aria-hidden="true" className="size-4" />
              )}
            </button>
          ) : null}
        </div>
      </div>

      <HeroProofCodePane
        codeLines={frame.codeLines}
        activeLine={frame.activeLine}
        verified={frame.verified}
      />

      <div
        className={cn(
          "flex min-h-[48px] flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 transition-colors duration-300",
          frame.verified
            ? "border-success-border bg-success-surface"
            : "border-border bg-secondary/45"
        )}
      >
        {frame.verified ? (
          <>
            <span className="inline-flex items-center gap-2 text-xs font-bold text-success-foreground sm:text-sm">
              <CheckCircle2
                aria-hidden="true"
                strokeWidth={2}
                className="size-4 shrink-0 text-success"
              />
              <span>{HERO_PROOF_COPY.verifiedStatusLabel}</span>
            </span>
            <span className="text-xs font-medium text-success-foreground/85">
              <BidiText text={HERO_PROOF_COPY.verifiedKernelLabel} />
            </span>
          </>
        ) : (
          <>
            <span className="text-xs font-semibold text-muted-foreground">
              {HERO_PROOF_COPY.goalLabel}
            </span>
            <code
              dir="ltr"
              className="font-mono text-xs font-medium text-foreground sm:text-sm [unicode-bidi:isolate]"
            >
              <span className="font-normal text-code-symbol">⊢ </span>
              {frame.goal}
            </code>
          </>
        )}
      </div>
    </div>
  );
}
