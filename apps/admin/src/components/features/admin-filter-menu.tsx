"use client";

import { useId, useState, type ReactNode } from "react";
import { Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { selectedValues } from "@/lib/filter-values";

type Option = { value: string; label: string };
type Field<K> = { key: K; label: string; defaultValue?: string } & (
  | { options: readonly Option[]; single?: boolean }
  | { minFrom?: K; maxFrom?: K; date: true }
);

export function filterOptions<T extends string>(
  values: readonly T[],
  labels?: Readonly<Record<T, string>>
) {
  return values.map((value) => ({
    value,
    label: labels?.[value] ?? value.charAt(0).toUpperCase() + value.slice(1),
  }));
}

export function namedOptions(items: readonly { id: string; name: string }[] | undefined) {
  return (items ?? []).map(({ id, name }) => ({ value: id, label: name }));
}

export function filterSelectionLabel(value: string) {
  const count = selectedValues(value).length;
  return count > 1 ? `${count} selected` : undefined;
}

export function AdminFilterMenu<K extends string>({
  values,
  fields,
  onApply,
  validate,
  children,
}: {
  values: Record<K, string>;
  fields: readonly Field<K>[];
  onApply: (values: Record<K, string>) => void;
  validate?: (values: Record<K, string>) => string | undefined;
  children: ReactNode;
}) {
  const [draft, setDraft] = useState<Record<K, string> | null>(null);
  const title = useId();
  const defaults = (field: Field<K>) => field.defaultValue ?? ("date" in field ? "" : "all");
  const active = fields.reduce(
    (count, field) =>
      count +
      (values[field.key] === defaults(field) ? 0 : selectedValues(values[field.key]).length),
    0
  );
  const error = draft && validate?.(draft);

  return (
    <>
      <div className="shrink-0 md:hidden">
        <Popover open={draft !== null} onOpenChange={(open) => setDraft(open ? values : null)}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="relative"
              aria-label={active ? `Filters, ${active} active` : "Filters"}
            >
              <Filter aria-hidden />
              {active > 0 && (
                <span className="bg-primary text-primary-foreground absolute -top-1.5 -right-1.5 rounded-full px-1.5 text-[10px] leading-4 font-semibold">
                  {active}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            aria-labelledby={title}
            collisionPadding={12}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus();
            }}
            className="flex max-h-[var(--radix-popover-content-available-height)] w-[min(22rem,calc(100vw-1.5rem))] flex-col p-0"
          >
            <h2 id={title} className="shrink-0 border-b px-4 py-3 text-sm font-semibold">
              Filters
            </h2>
            {draft && (
              <form
                className="flex min-h-0 flex-col"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (error) return;
                  onApply(draft);
                  setDraft(null);
                }}
              >
                <div className="min-h-0 space-y-3 overflow-y-auto overscroll-contain px-4 py-3">
                  {fields.map((field) => (
                    <FilterField
                      key={field.key}
                      field={field}
                      value={draft[field.key]}
                      min={"date" in field && field.minFrom ? draft[field.minFrom] : undefined}
                      max={"date" in field && field.maxFrom ? draft[field.maxFrom] : undefined}
                      onChange={(value) =>
                        setDraft((current) => current && { ...current, [field.key]: value })
                      }
                    />
                  ))}
                </div>
                <div className="shrink-0 space-y-2 border-t p-3">
                  {error && (
                    <p className="text-destructive text-sm" role="alert">
                      {error}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11"
                      onClick={() => {
                        const cleared = { ...draft };
                        for (const field of fields) cleared[field.key] = defaults(field);
                        setDraft(cleared);
                      }}
                    >
                      Clear
                    </Button>
                    <Button type="submit" className="min-h-11" disabled={Boolean(error)}>
                      Apply
                    </Button>
                  </div>
                </div>
              </form>
            )}
          </PopoverContent>
        </Popover>
      </div>
      <div className="hidden md:contents">{children}</div>
    </>
  );
}

function FilterField<K>({
  field,
  value,
  min,
  max,
  onChange,
}: {
  field: Field<K>;
  value: string;
  min?: string;
  max?: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  if ("date" in field) {
    return (
      <label className="block space-y-1.5 text-sm font-medium">
        <span>{field.label}</span>
        <Input
          type="date"
          min={min || undefined}
          max={max || undefined}
          value={value}
          className="min-h-11"
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
    );
  }

  if (!field.options.length) return null;
  const selected = selectedValues(value);
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 text-sm font-semibold">{field.label}</legend>
      {field.options.map((option, index) => {
        const optionId = `${id}-${index}`;
        return (
          <label
            key={option.value}
            htmlFor={optionId}
            className="hover:bg-muted flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-1.5 text-sm"
          >
            {field.single ? (
              <input
                id={optionId}
                type="radio"
                name={id}
                value={option.value}
                checked={value === option.value}
                onChange={() => onChange(option.value)}
                className="accent-primary size-4 shrink-0"
              />
            ) : (
              <Checkbox
                id={optionId}
                checked={selected.includes(option.value)}
                onCheckedChange={(checked) => {
                  const next = new Set(selected);
                  if (checked === true) next.add(option.value);
                  else next.delete(option.value);
                  onChange(
                    field.options
                      .filter((item) => next.has(item.value))
                      .map((item) => item.value)
                      .join(",") || "all"
                  );
                }}
              />
            )}
            <span className="min-w-0 wrap-break-word">{option.label}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
