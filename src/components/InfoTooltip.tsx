import { useId, useState } from "react";
import { Info } from "lucide-react";
import { CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface InfoTooltipProps {
  text: React.ReactNode;
  label?: string;
}

export function InfoTooltip({ text, label }: InfoTooltipProps) {
  return (
    <TooltipIcon label={label} symbol={<Info className="h-3 w-3" aria-hidden="true" />}>
      {text}
    </TooltipIcon>
  );
}

interface FieldHelpProps {
  label: string;
  meaning: string;
  formula?: React.ReactNode;
  context?: React.ReactNode;
  example?: React.ReactNode;
}

/** Accessible field documentation for hover, keyboard focus, and touch. */
export function FieldHelp({ label, meaning, formula, context, example }: FieldHelpProps) {
  return (
    <TooltipIcon label={label} symbol={<Info className="h-3 w-3" aria-hidden="true" />}>
      <div className="space-y-2">
        <p>{meaning}</p>
        {formula && (
          <div>
            <div className="mb-0.5 font-semibold text-foreground">Formula</div>
            <div className="font-mono text-[11px] leading-relaxed whitespace-pre-line">{formula}</div>
          </div>
        )}
        {context && (
          <div>
            <div className="mb-0.5 font-semibold text-foreground">Interpretation</div>
            <div>{context}</div>
          </div>
        )}
        {example && (
          <div>
            <div className="mb-0.5 font-semibold text-foreground">Example</div>
            <div>{example}</div>
          </div>
        )}
      </div>
    </TooltipIcon>
  );
}

function TooltipIcon({ children, label, symbol }: { children: React.ReactNode; label?: string; symbol: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const helpLabel = label || "this field";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <span onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="relative ml-1 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 cursor-help select-none align-middle transition-colors hover:bg-blue-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring dark:bg-blue-900/40 dark:text-blue-300 dark:hover:bg-blue-800/60"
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
          {symbol}
        </button>
      </PopoverTrigger>
      </span>
      <PopoverContent
        id={id}
        role="tooltip"
        sideOffset={8}
        collisionPadding={12}
        className="w-80 max-w-[calc(100vw-24px)] text-xs leading-relaxed shadow-xl"
        onEscapeKeyDown={() => setOpen(false)}
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <div className="mb-1 font-semibold text-muted-foreground">{helpLabel}</div>
        {children}
      </PopoverContent>
    </Popover>
  );
}

interface SectionHeaderProps {
  title: string;
  tooltip: string;
  required?: boolean;
  subtitle?: string;
  children?: React.ReactNode;
}

export function SectionHeader({ title, tooltip, required, subtitle, children }: SectionHeaderProps) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 flex-wrap">
        <CardTitle className="text-base">
          {title}
          <InfoTooltip text={tooltip} label={title} />
        </CardTitle>
        {required !== undefined && (
          <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${required ? 'bg-destructive/10 text-destructive' : 'bg-secondary text-secondary-foreground'}`}>
            {required ? 'Required' : 'Optional'}
          </span>
        )}
        {children}
      </div>
      {subtitle && (
        <p className="text-xs text-muted-foreground leading-relaxed">{subtitle}</p>
      )}
    </div>
  );
}
