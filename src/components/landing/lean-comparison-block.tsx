import { Check, X } from "lucide-react";
import { BidiText } from "@/components/ui/bidi-text";
import { WHAT_IS_LEAN_SECTION } from "@/data/landing";

function SupportCell({ supported }: { supported: boolean }) {
  return supported ? (
    <>
      <span className="inline-flex size-6 items-center justify-center rounded-full bg-success-surface text-success">
        <Check aria-hidden="true" strokeWidth={2.5} className="size-3.5" />
      </span>
      <span className="sr-only">دارد</span>
    </>
  ) : (
    <>
      <span className="inline-flex size-6 items-center justify-center rounded-full bg-destructive-surface/75 text-destructive">
        <X aria-hidden="true" strokeWidth={2.25} className="size-3.5" />
      </span>
      <span className="sr-only">ندارد</span>
    </>
  );
}

export function LeanComparisonBlock() {
  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card">
      <table className="w-full border-collapse text-start">
        <thead>
          <tr className="border-b border-border text-xs font-bold sm:text-sm">
            <th
              scope="col"
              className="bg-secondary/50 px-3.5 py-3.5 text-start text-muted-foreground sm:px-5"
            >
              {WHAT_IS_LEAN_SECTION.featureColumnLabel}
            </th>
            <th
              scope="col"
              className="w-14 border-s border-border bg-secondary/50 px-2 py-3.5 text-center text-muted-foreground sm:w-[76px]"
            >
              {WHAT_IS_LEAN_SECTION.paperColumnLabel}
            </th>
            <th
              scope="col"
              className="w-[72px] border-s border-border bg-success-surface/70 px-2 py-3.5 text-center text-success-foreground sm:w-[88px]"
            >
              <BidiText text={WHAT_IS_LEAN_SECTION.leanColumnLabel} />
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-border">
          {WHAT_IS_LEAN_SECTION.rows.map((row) => (
            <tr key={row.id}>
              <th
                scope="row"
                className="px-3.5 py-3.5 text-start text-[0.8125rem] leading-[1.7] font-medium text-foreground sm:px-5 sm:text-sm"
              >
                <BidiText text={row.feature} />
              </th>

              <td className="border-s border-border px-2 py-3.5 text-center align-middle">
                <SupportCell supported={row.paper} />
              </td>

              <td className="border-s border-border bg-success-surface/30 px-2 py-3.5 text-center align-middle">
                <SupportCell supported={row.lean} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
