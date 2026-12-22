import type {
  AutocompleteItem,
  CompletionKind,
} from "@/engine/lean-autocomplete";
import { cn } from "@/lib/utils";

const KIND_LABELS: Record<CompletionKind, string> = {
  tactic: "تکتیک",
  lemma: "لم",
  hyp: "فرض",
  symbol: "نماد",
};

const KIND_STYLES: Record<CompletionKind, string> = {
  tactic: "bg-accent text-accent-foreground",
  lemma: "bg-success-surface text-success-foreground",
  hyp: "bg-hint-surface text-hint-foreground",
  symbol: "bg-secondary text-secondary-foreground",
};

export interface EditorAutocompleteProps {
  id: string;
  items: readonly AutocompleteItem[];
  selectedIndex: number;
  top: number;
  left: number;
  onHover: (index: number) => void;
  onSelect: (item: AutocompleteItem) => void;
}

export function EditorAutocomplete({
  id,
  items,
  selectedIndex,
  top,
  left,
  onHover,
  onSelect,
}: EditorAutocompleteProps) {
  if (items.length === 0) return null;

  return (
    <ul
      id={id}
      role="listbox"
      aria-label="پیشنهادهای خودکار کد"
      style={{ top, left }}
      className="animate-step-enter absolute z-30 w-64 max-w-[calc(100%-16px)] overflow-hidden rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-md"
    >
      {items.map((item, idx) => {
        const active = idx === selectedIndex;
        return (
          <li
            id={`${id}-option-${idx}`}
            key={item.id}
            role="option"
            aria-selected={active}
            onMouseDown={(e) => {
              e.preventDefault();
              onSelect(item);
            }}
            onMouseEnter={() => onHover(idx)}
            className={cn(
              "flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors",
              active ? "bg-muted text-foreground" : "text-foreground/90"
            )}
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={cn(
                  "shrink-0 rounded px-1.5 py-0.5 font-sans text-[10px] font-semibold",
                  KIND_STYLES[item.kind]
                )}
              >
                {KIND_LABELS[item.kind]}
              </span>
              <span className="truncate font-mono text-xs font-medium">
                {item.label}
              </span>
            </div>

            <span
              dir="rtl"
              className="shrink-0 truncate font-sans text-[11px] text-muted-foreground"
            >
              {item.detail}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

