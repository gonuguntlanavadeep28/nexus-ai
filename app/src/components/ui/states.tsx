import * as React from "react";
import { AlertTriangle, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

/** Empty and error states — every list/module uses these (PRD global rule). */
function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-md border border-dashed border-hairline px-6 py-14 text-center",
        className,
      )}
    >
      <span className="grid size-12 place-items-center rounded-full border border-hairline text-grey">
        <Inbox className="size-5" aria-hidden />
      </span>
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      {description ? (
        <p className="max-w-md text-sm leading-relaxed text-grey">{description}</p>
      ) : null}
      {action}
    </div>
  );
}

function ErrorState({
  title = "Something went wrong",
  description,
  action,
  className,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-3 rounded-md border border-danger/30 bg-danger/[0.04] px-6 py-14 text-center",
        className,
      )}
    >
      <span className="grid size-12 place-items-center rounded-full border border-danger/40 text-danger">
        <AlertTriangle className="size-5" aria-hidden />
      </span>
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      {description ? (
        <p className="max-w-md text-sm leading-relaxed text-body">{description}</p>
      ) : null}
      {action}
    </div>
  );
}

export { EmptyState, ErrorState };
