import { ArrowUpRight, type LucideIcon } from "lucide-react";

export interface HelpWorkflowItem {
  label: string;
  description: string;
  icon: LucideIcon;
  tab: string;
}

interface HelpWorkflowProps {
  items: HelpWorkflowItem[];
  onOpenTab?: (tab: string) => void;
  ariaLabel?: string;
}

export function HelpWorkflow({ items, onOpenTab, ariaLabel = "Calculator workflow" }: HelpWorkflowProps) {
  return (
    <ol aria-label={ariaLabel} className="flex flex-wrap gap-2">
      {items.map((item, index) => {
        const Icon = item.icon;
        const content = (
          <>
            <span className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-primary/10 p-1.5 text-primary">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Step {index + 1}
              </span>
            </span>
            <span className="mt-2 block text-sm font-semibold text-foreground">{item.label}</span>
            <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{item.description}</span>
            {onOpenTab && (
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary">
                Open tab <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </span>
            )}
          </>
        );

        return (
          <li key={item.label} className="min-w-[120px] flex-1">
            {onOpenTab ? (
              <button
                type="button"
                onClick={() => onOpenTab(item.tab)}
                className="h-full w-full rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary/50 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`Open ${item.label} tab`}
              >
                {content}
              </button>
            ) : (
              <div className="h-full rounded-lg border bg-card p-3">{content}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
