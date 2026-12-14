import { ConvexError } from "convex/values";
import { useEffect, useRef, useState, type ReactNode } from "react";

export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(
        err instanceof ConvexError
          ? String(err.data)
          : "Could not save changes. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run };
}

export function ActionDialog({
  title,
  children,
  confirm,
  disabled,
  danger,
  close,
  submit,
}: {
  title: string;
  children: ReactNode;
  confirm: string;
  disabled?: boolean;
  danger?: boolean;
  close: () => void;
  submit: () => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { busy, error, run } = useAction();
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="action-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!disabled) void run(submit);
        }}
      >
        <h2 id="action-title">{title}</h2>
        <fieldset disabled={busy}>{children}</fieldset>
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button type="button" disabled={busy} onClick={close}>
            Cancel
          </button>
          <button
            className={danger ? "danger" : "primary"}
            disabled={busy || disabled}
          >
            {confirm}
          </button>
        </div>
      </form>
    </dialog>
  );
}
