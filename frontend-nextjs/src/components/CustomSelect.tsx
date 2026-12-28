"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
}

interface CustomSelectProps {
  id?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  size?: "sm" | "md";
}

export function CustomSelect({
  id,
  value,
  options,
  onChange,
  disabled = false,
  placeholder = "Pilih opsi...",
  size = "sm",
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) ?? null;

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const paddingClass = size === "md" ? "px-3 py-2 text-sm" : "px-2.5 py-1.5 text-xs";

  return (
    <div ref={rootRef} className="relative w-full">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 rounded-md border bg-[var(--bg-surface)] text-left font-medium transition outline-none disabled:cursor-not-allowed disabled:bg-[var(--bg-subtle)] disabled:opacity-70 ${paddingClass} ${
          open
            ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/15"
            : "border-[var(--border-hairline)] hover:border-[#cfcfc6] focus-visible:border-[var(--accent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]/15"
        }`}
      >
        <span
          className={`truncate ${
            selected ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"
          }`}
        >
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform duration-150 ${
            open ? "rotate-180 text-[var(--accent)]" : ""
          }`}
          strokeWidth={1.75}
        />
      </button>

      {open && !disabled && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-1.5 max-h-60 overflow-y-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 shadow-[0_10px_28px_-8px_rgba(24,24,27,0.14),0_2px_6px_-2px_rgba(24,24,27,0.06)]"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left transition ${
                    isSelected
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "text-[var(--text-primary)] hover:bg-[var(--bg-canvas)]"
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      className={`truncate text-xs ${
                        isSelected ? "font-semibold" : "font-medium"
                      }`}
                    >
                      {opt.label}
                    </p>
                    {opt.hint && (
                      <p
                        className={`mt-0.5 truncate text-[10px] ${
                          isSelected
                            ? "text-[var(--accent)]/80"
                            : "text-[var(--text-muted)]"
                        }`}
                      >
                        {opt.hint}
                      </p>
                    )}
                  </div>
                  {isSelected && (
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
                      strokeWidth={2}
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
