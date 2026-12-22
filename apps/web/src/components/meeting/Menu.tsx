"use client";
import { useEffect, useRef, useState } from "react";

/** Basit açılır menü: dışarı tıklayınca ya da Esc ile kapanır */
export function Menu({
  trigger,
  children,
  align = "right",
  up = false,
  label,
  testId,
}: {
  trigger: React.ReactNode;
  children: (close: () => void) => React.ReactNode;
  align?: "left" | "right";
  up?: boolean;
  label: string;
  testId?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen((o) => !o)} data-testid={testId} className="flex rounded-full">
        {trigger}
      </button>
      {open && (
        <div
          role="menu"
          // Telefonda alttan açılan tam genişlikte liste: hiçbir yöne taşmaz, uzunsa kaydırılır
          className={`absolute z-50 min-w-56 max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain max-sm:fixed max-sm:inset-x-2 max-sm:bottom-2 max-sm:top-auto max-sm:m-0 max-sm:max-h-[80dvh] rounded-xl border border-line bg-surface-2 py-1.5 text-base shadow-2xl ${
            align === "right" ? "right-0" : "left-0"
          } ${up ? "bottom-full mb-2" : "top-full mt-1"}`}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({
  onClick,
  children,
  danger,
  disabled,
  testId,
}: {
  onClick: () => void;
  children: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
  testId?: string;
}) {
  return (
    <button
      role="menuitem"
      type="button"
      disabled={disabled}
      onClick={onClick}
      data-testid={testId}
      className={`flex w-full items-center gap-2.5 px-4 py-3 text-left transition hover:bg-white/5 disabled:opacity-40 ${danger ? "text-red-300" : "text-slate-200"}`}
    >
      {children}
    </button>
  );
}

export function MenuSeparator() {
  return <div className="my-1.5 h-px bg-line" />;
}
