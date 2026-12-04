import { BorhanLogo } from "@/components/ui/borhan-logo";
import { AUTH_COPY } from "@/data/auth";

export function AuthShowcasePanel() {
  return (
    <aside
      aria-hidden="true"
      className="bg-math-dots hidden flex-col items-center justify-center gap-5 bg-primary p-10 text-center text-primary-foreground lg:col-span-5 lg:flex"
    >
      <BorhanLogo className="size-16 text-primary-foreground" />
      <span className="text-4xl font-extrabold tracking-tight">
        {AUTH_COPY.showcase.brand}
      </span>
    </aside>
  );
}
