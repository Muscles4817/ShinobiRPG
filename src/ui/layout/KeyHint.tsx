import { NUMBERED_CHOICES } from './useChoiceKeys';

/** The number key that takes a choice, shown on the desktop layout beside its label. */
export function KeyHint({ index }: { readonly index: number }) {
  if (index >= NUMBERED_CHOICES) return null;
  return (
    <kbd className="key-hint" aria-hidden="true">
      {index + 1}
    </kbd>
  );
}

/** The key that works a control (Space, Enter, S), shown on it on the desktop layout only (CSS). */
export function KeyCap({ name }: { readonly name: string }) {
  return (
    <kbd className="key-hint key-cap" aria-hidden="true">
      {name}
    </kbd>
  );
}
