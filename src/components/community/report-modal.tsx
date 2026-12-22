"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { COMMUNITY_COPY, FORUM_REPORT_REASONS } from "@/data/community";
import { submitForumReport } from "@/lib/community";
import type { ForumTargetType } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export interface ReportModalProps {
  open: boolean;
  reporterId: string | null;
  targetType: ForumTargetType;
  targetId: string;
  onClose: () => void;
}

export function ReportModal({
  open,
  reporterId,
  targetType,
  targetId,
  onClose,
}: ReportModalProps) {
  const [selectedReason, setSelectedReason] = useState<string>(
    FORUM_REPORT_REASONS[0]
  );
  const [customNote, setCustomNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleResetAndClose(): void {
    setSubmitted(false);
    setError(null);
    setCustomNote("");
    onClose();
  }

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!reporterId) return;

    const reasonText = customNote.trim()
      ? `${selectedReason} — ${customNote.trim()}`
      : selectedReason;

    setSubmitting(true);
    setError(null);
    try {
      await submitForumReport({
        reporterId,
        targetType,
        targetId,
        reason: reasonText,
      });
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "ثبت گزارش ناموفق بود. لطفاً دوباره تلاش کنید."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      title={COMMUNITY_COPY.reportModal.title}
      onClose={handleResetAndClose}
    >
      {submitted ? (
        <div className="flex flex-col items-center gap-4 py-2 text-center">
          <span className="flex size-12 items-center justify-center rounded-full border border-success-border bg-success-surface text-success">
            <CheckCircle2 aria-hidden="true" strokeWidth={2} className="size-6" />
          </span>
          <p className="text-sm font-medium text-foreground">
            {COMMUNITY_COPY.reportModal.successMessage}
          </p>
          <Button type="button" onClick={handleResetAndClose} className="w-full">
            بستن
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <p className="text-xs leading-[1.8] text-muted-foreground">
            {COMMUNITY_COPY.reportModal.description}
          </p>

          <div
            role="radiogroup"
            aria-label={COMMUNITY_COPY.reportModal.reasonGroupLabel}
            className="flex flex-col gap-2"
          >
            {FORUM_REPORT_REASONS.map((reason) => {
              const active = selectedReason === reason;
              return (
                <label
                  key={reason}
                  className={cn(
                    "flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2 text-start text-xs font-medium transition-colors",
                    active
                      ? "border-primary bg-accent text-accent-foreground"
                      : "border-border bg-background text-foreground hover:bg-muted"
                  )}
                >
                  <input
                    type="radio"
                    name="report-reason"
                    value={reason}
                    checked={active}
                    onChange={() => setSelectedReason(reason)}
                    className="size-4 shrink-0 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <span>{reason}</span>
                </label>
              );
            })}
          </div>

          <textarea
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            aria-label={COMMUNITY_COPY.reportModal.customNoteLabel}
            rows={2}
            maxLength={350}
            placeholder={COMMUNITY_COPY.reportModal.customPlaceholder}
            className="w-full resize-none rounded-xl border border-input bg-background px-3 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25"
          />

          {error ? (
            <p role="alert" className="text-xs font-medium text-destructive">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={handleResetAndClose}
            >
              {COMMUNITY_COPY.detail.cancelLabel}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? COMMUNITY_COPY.reportModal.submittingLabel
                : COMMUNITY_COPY.reportModal.submitLabel}
            </Button>
          </div>
        </form>
      )}
    </ModalDialog>
  );
}

