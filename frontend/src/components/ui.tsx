import { useEffect, useRef, type ReactNode } from 'react';
import type { Category } from '../types';

const CATEGORY_STYLES: Record<Category, string> = {
  concert: 'bg-concert',
  conference: 'bg-conference',
  sports: 'bg-sports',
  theatre: 'bg-theatre',
  comedy: 'bg-comedy',
  festival: 'bg-festival',
};

export function CategoryBadge({ category }: { category: Category }) {
  return (
    <span
      className={`${CATEGORY_STYLES[category]} inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white`}
    >
      {category}
    </span>
  );
}

export function categoryColor(category: Category): string {
  return CATEGORY_STYLES[category];
}

/** Accessible modal built on the native <dialog> element (focus trap + Esc for free). */
export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    // showModal gives a backdrop, focus trap and Esc-to-close. jsdom (tests) lacks it,
    // so fall back to simply marking the dialog open there.
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    return () => {
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
    };
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={ref}
      aria-label={title}
      // Esc fires "cancel"; we close via React state rather than the native
      // "close" event, which also fires when the effect cleanup closes the dialog.
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-3xl bg-paper p-0 text-ink shadow-2xl backdrop:bg-ink/50 backdrop:backdrop-blur-sm"
    >
      <div className="p-6 sm:p-8">
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 className="text-2xl font-bold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-ink-soft hover:bg-ink/10 hover:text-ink">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="grain rounded-3xl border-2 border-dashed border-ink/15 px-6 py-16 text-center">
      <p className="font-display text-2xl font-bold">{title}</p>
      {children && <div className="mt-2 text-ink-soft">{children}</div>}
    </div>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="flex justify-center py-16">
      <span className="h-8 w-8 animate-spin rounded-full border-4 border-ink/15 border-t-accent" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">
      {children}
    </p>
  );
}
