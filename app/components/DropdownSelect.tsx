"use client";

import { useEffect, useId, useRef, useState } from "react";

export type DropdownOption = {
  value: string;
  label: string;
  description?: string | null;
};

export type DropdownSelection =
  | { multiple?: false; value: string; onChange: (value: string) => void }
  | { multiple: true; value: string[]; onChange: (value: string[]) => void };

type Props = DropdownSelection & {
  options: DropdownOption[];
  ariaLabel: string;
  triggerClassName: string;
  id?: string;
  placeholder?: string;
  allLabel?: string;
  disabled?: boolean;
  infoHeading?: string;
};

export default function DropdownSelect({
  options,
  ariaLabel,
  triggerClassName,
  id,
  placeholder = "選択してください",
  allLabel,
  disabled = false,
  infoHeading = "説明",
  ...selection
}: Props) {
  const [open, setOpen] = useState(false);
  const [info, setInfo] = useState<DropdownOption | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open && !info) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (info) setInfo(null);
      else setOpen(false);
    }

    function handleMouseDown(e: MouseEvent) {
      if (info) return;
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleMouseDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [open, info]);

  const values = selection.multiple ? selection.value : selection.value ? [selection.value] : [];
  const selected = options.find((option) => values.includes(option.value));
  const currentLabel = values.length > 1
    ? selected ? `${selected.label}ほか${values.length - 1}件` : `${values.length}件選択中`
    : selected?.label ?? (values.length ? "1件選択中" : allLabel ?? placeholder);
  const isPlaceholder = values.length === 0 && allLabel === undefined;

  function choose(next: string) {
    if (selection.multiple) {
      selection.onChange(
        !next ? [] : values.includes(next) ? values.filter((value) => value !== next) : [...values, next],
      );
    } else {
      selection.onChange(next);
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        id={id}
        disabled={disabled}
        aria-haspopup="true"
        aria-expanded={open && !disabled}
        aria-label={`${ariaLabel}（現在: ${currentLabel}）`}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60 ${triggerClassName} ${
          isPlaceholder ? "text-[color:var(--muted-foreground)]" : ""
        }`}
      >
        <span className="truncate">{currentLabel}</span>
        <span aria-hidden className="text-xs">
          ▾
        </span>
      </button>

      {open && !disabled && (
        <ul className="absolute left-0 z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-[color:var(--border)] bg-white py-1 text-[color:var(--foreground)] shadow-lg">
          {allLabel !== undefined && (
            <li>
              <button
                type="button"
                aria-current={values.length === 0 ? "true" : undefined}
                disabled={selection.multiple && values.length === 0}
                onClick={() => choose("")}
                className={`w-full px-4 py-2.5 text-left text-sm font-medium hover:bg-[color:var(--background)] ${
                  values.length === 0 ? "font-bold text-[color:var(--primary)]" : ""
                }`}
              >
                {selection.multiple && values.length > 0 ? "選択をすべて解除" : allLabel}
              </button>
            </li>
          )}
          {options.map((option) => {
            const isSelected = values.includes(option.value);
            return (
              <li key={option.value} className="flex items-center">
                {selection.multiple ? (
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-4 py-2.5 text-sm font-medium hover:bg-[color:var(--background)]">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => choose(option.value)}
                      className="shrink-0 accent-[color:var(--primary)]"
                    />
                    {option.label}
                  </label>
                ) : (
                  <button
                    type="button"
                    aria-current={isSelected ? "true" : undefined}
                    onClick={() => choose(option.value)}
                    className={`min-w-0 flex-1 px-4 py-2.5 text-left text-sm font-medium hover:bg-[color:var(--background)] ${
                      isSelected ? "font-bold text-[color:var(--primary)]" : ""
                    }`}
                  >
                    {option.label}
                  </button>
                )}
                {option.description && (
                  <button
                    type="button"
                    aria-label={`${option.label}の説明を表示`}
                    onClick={() => setInfo(option)}
                    className="mr-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[color:var(--border)] text-xs font-bold text-[color:var(--muted-foreground)] transition-colors hover:bg-[color:var(--background)]"
                  >
                    ?
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {info && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4"
          onClick={() => setInfo(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="w-full max-w-sm rounded-2xl bg-white p-6 text-[color:var(--foreground)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <h4 id={titleId} className="text-lg font-black">
                {info.label}
              </h4>
              <button
                type="button"
                aria-label="閉じる"
                onClick={() => setInfo(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--background)] text-sm font-bold transition-colors hover:bg-[color:var(--border)]"
              >
                ✕
              </button>
            </div>
            <p className="mb-1 text-xs font-bold text-[color:var(--muted-foreground)]">
              {infoHeading}
            </p>
            <p className="text-sm leading-relaxed">{info.description}</p>
          </div>
        </div>
      )}
    </div>
  );
}
