import { useEffectEvent, useLayoutEffect, useRef } from "react";

const focusable =
  'button:enabled, a[href], input:enabled:not([type="hidden"]), select:enabled, textarea:enabled, [tabindex]:not([tabindex="-1"])';

export function useDialogFocus(onDismiss: () => void, escapeDismiss = true) {
  const dialogRef = useRef<HTMLElement>(null);
  const initialFocus = useRef<HTMLButtonElement>(null);
  const dismiss = useEffectEvent(() => {
    if (escapeDismiss) onDismiss();
  });

  useLayoutEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    initialFocus.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        dismiss();
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = dialogRef.current;
      const controls = dialog?.querySelectorAll<HTMLElement>(focusable);
      if (!controls?.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      const current = document.activeElement;
      if (!dialog?.contains(current) || current === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
    };
  }, []);
  return { dialogRef, initialFocus };
}
