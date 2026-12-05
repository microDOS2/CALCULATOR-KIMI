import { useId, useState } from "react";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface FormulaTooltipProps {
  children: React.ReactNode;
  formula: React.ReactNode;
  label?: string;
  meaning?: string;
  context?: React.ReactNode;
}

export function FormulaTooltip({ children, formula, label, meaning, context }: FormulaTooltipProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const helpLabel = label || "calculated value";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div
          className="relative inline-flex items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          role="button"
          tabIndex={0}
          aria-label={`Explain ${helpLabel}`}
          aria-describedby={open ? id : undefined}
          aria-expanded={open}
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onClick={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setOpen(true);
            }
            if (event.key === "Escape") setOpen(false);
          }}
        >
          {children}
        </div>
      </PopoverAnchor>
      <TooltipBody id={id} label={helpLabel} formula={formula} meaning={meaning} context={context} onEscape={() => setOpen(false)} />
    </Popover>
  );
}

export function FormulaBadge({ formula, label, meaning, context }: { formula: React.ReactNode; label?: string; meaning?: string; context?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const helpLabel = label || "formula";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <span onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="relative ml-1 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] text-muted-foreground cursor-help select-none align-middle transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          aria-label={`Explain ${helpLabel}`}
          aria-describedby={open ? id : undefined}
          aria-expanded={open}
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
          onFocusCapture={() => setOpen(true)}
          onBlurCapture={() => setOpen(false)}
          onClick={(event) => {
            event.preventDefault();
            setOpen(true);
          }}
        >
          ƒ
        </button>
      </PopoverTrigger>
      </span>
      <TooltipBody id={id} label={helpLabel} formula={formula} meaning={meaning} context={context} onEscape={() => setOpen(false)} />
    </Popover>
  );
}

function TooltipBody({ id, label, formula, meaning, context, onEscape }: { id: string; label: string; formula: React.ReactNode; meaning?: string; context?: React.ReactNode; onEscape: () => void }) {
  return (
    <PopoverContent
      id={id}
      role="tooltip"
      sideOffset={8}
      collisionPadding={12}
      className="w-80 max-w-[calc(100vw-24px)] text-xs leading-relaxed shadow-xl"
      onEscapeKeyDown={onEscape}
      onOpenAutoFocus={(event) => event.preventDefault()}
    >
      <div className="mb-1 font-semibold text-muted-foreground">{label}</div>
      <div className="space-y-2">
        {meaning && <p>{meaning}</p>}
        <div>
          <div className="mb-0.5 font-semibold text-foreground">Formula</div>
          <div className="font-mono text-[11px] leading-relaxed whitespace-pre-line">{formula}</div>
        </div>
        {context && (
          <div>
            <div className="mb-0.5 font-semibold text-foreground">Interpretation</div>
            <div>{context}</div>
          </div>
        )}
      </div>
    </PopoverContent>
  );
}
