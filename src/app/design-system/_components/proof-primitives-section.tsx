"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { InlineCode, ProofBlock } from "@/components/ui/proof-block";
import { TacticChip } from "@/components/ui/tactic-chip";
import {
  PROOF_BLOCK_SPECIMENS,
  TACTIC_CHIP_SPECIMENS,
} from "@/data/design-system";

const INITIAL_SELECTED_IDS = TACTIC_CHIP_SPECIMENS.filter(
  (item) => item.defaultSelected && !item.disabled
).map((item) => item.id);

export function ProofPrimitivesSection() {
  const [selectedIds, setSelectedIds] =
    useState<string[]>(INITIAL_SELECTED_IDS);

  function handleToggleTactic(id: string): void {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const selectedTactics = TACTIC_CHIP_SPECIMENS.filter((item) =>
    selectedIds.includes(item.id)
  );

  return (
    <section
      aria-labelledby="proof-primitives-heading"
      className="flex flex-col gap-8"
    >
      <div className="flex flex-col gap-2">
        <h2
          id="proof-primitives-heading"
          className="text-[1.375rem] leading-[1.45] font-bold text-foreground sm:text-[1.625rem]"
        >
          اجزای اختصاصی اثبات Lean 4
        </h2>
        <p className="max-w-[65ch] text-sm leading-[1.8] text-muted-foreground sm:text-[0.9375rem]">
          پیش‌نمایش بصری چیپ‌های تاکتیک و بلوک‌های نمایش اثبات با ایزوله‌سازی
          کامل <InlineCode>dir=&quot;ltr&quot;</InlineCode> و پیمایش افقی ایمن در
          صفحه‌نمایش‌های کوچک.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>چیپ‌های تاکتیک تعاملی</CardTitle>
          <CardDescription>
            روی هر چیپ فعال کلیک کنید تا تغییر میان حالت پیش‌فرض و انتخاب‌شده را
            بررسی کنید.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2.5">
            {TACTIC_CHIP_SPECIMENS.map((item) => (
              <TacticChip
                key={item.id}
                tactic={item.tactic}
                selected={selectedIds.includes(item.id)}
                disabled={item.disabled}
                onClick={() => handleToggleTactic(item.id)}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/60 px-4 py-3 text-xs text-muted-foreground">
            <span>
              حالت‌های پشتیبانی‌شده: پیش‌فرض، انتخاب‌شده (با مرز لاجوردی و تیک)
              و غیرفعال.
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-foreground">انتخاب فعلی:</span>
              {selectedTactics.length > 0 ? (
                selectedTactics.map((item) => (
                  <InlineCode key={item.id}>{item.tactic}</InlineCode>
                ))
              ) : (
                <span>هیچ تاکتیکی انتخاب نشده است</span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {PROOF_BLOCK_SPECIMENS.map((specimen) => (
          <ProofBlock
            key={specimen.id}
            title={specimen.titleFa}
            lines={specimen.lines}
            proofState={specimen.proofState}
          />
        ))}
      </div>
    </section>
  );
}

