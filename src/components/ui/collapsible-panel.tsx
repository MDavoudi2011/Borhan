import * as React from "react";
import { cn } from "@/lib/utils";

export interface CollapsiblePanelProps {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}

export function CollapsiblePanel({
  open,
  children,
  className,
}: CollapsiblePanelProps) {
  return (
    <div
      aria-hidden={!open}
      inert={!open}
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-250 ease-out",
        open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        className
      )}
    >
      <div className="overflow-hidden">{children}</div>
    </div>
  );
}

