"use client";

import { Suspense, lazy } from "react";
import type { MathTextProps } from "@/components/ui/math-text";
import { cn } from "@/lib/utils";

const LoadedMathText = lazy(() =>
  import("@/components/ui/math-text").then((mod) => ({ default: mod.MathText }))
);

function MathTextFallback({ text, className }: MathTextProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 text-start [text-wrap:pretty] sm:gap-3",
        className
      )}
    >
      <p className="[text-wrap:pretty]">
        {text.replace(/\$\$?/g, "").replace(/\*\*/g, "")}
      </p>
    </div>
  );
}

const MATH_MARKUP = /[$\x60]|\*\*/;

export function LazyMathText(props: MathTextProps) {
  if (!MATH_MARKUP.test(props.text)) {
    return <MathTextFallback {...props} />;
  }

  return (
    <Suspense fallback={<MathTextFallback {...props} />}>
      <LoadedMathText {...props} />
    </Suspense>
  );
}
