import { useEffect, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ConfirmOptions = {
  title?: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
};

type PromptOptions = {
  title: string;
  description?: string;
  placeholder?: string;
  defaultValue?: string;
  inputType?: "text" | "password" | "email";
  confirmLabel?: string;
  cancelLabel?: string;
  minLength?: number;
};

type PendingConfirm = {
  kind: "confirm";
  options: ConfirmOptions;
  resolve: (value: boolean) => void;
};

type PendingPrompt = {
  kind: "prompt";
  options: PromptOptions;
  resolve: (value: string | null) => void;
};

type PendingDialog = PendingConfirm | PendingPrompt | null;

let openDialog: ((dialog: PendingDialog) => void) | null = null;

/** Open an in-app confirmation modal. Returns true if confirmed, false if cancelled. */
export function confirmAction(
  input: string | ConfirmOptions,
): Promise<boolean> {
  const options: ConfirmOptions =
    typeof input === "string" ? { description: input } : input;
  return new Promise((resolve) => {
    if (!openDialog) {
      resolve(false);
      return;
    }
    openDialog({ kind: "confirm", options, resolve });
  });
}

/** Open an in-app input prompt modal. Returns the entered value, or null if cancelled. */
export function promptValue(options: PromptOptions): Promise<string | null> {
  return new Promise((resolve) => {
    if (!openDialog) {
      resolve(null);
      return;
    }
    openDialog({ kind: "prompt", options, resolve });
  });
}

/** Mount once inside the root layout so confirmAction and promptValue work anywhere. */
export function AppDialogHost() {
  const [active, setActive] = useState<PendingDialog>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    openDialog = (dialog) => {
      if (dialog?.kind === "prompt") {
        setValue(dialog.options.defaultValue ?? "");
        setError(null);
      }
      setActive(dialog);
    };
    return () => {
      openDialog = null;
    };
  }, []);

  if (!active) return null;

  if (active.kind === "confirm") {
    const close = (result: boolean) => {
      active.resolve(result);
      setActive(null);
    };
    return (
      <AlertDialog
        open
        onOpenChange={(open) => {
          if (!open) close(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {active.options.title ?? "Confirm action"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {active.options.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => close(false)}>
              {active.options.cancelLabel ?? "Cancel"}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => close(true)}
              className={
                active.options.destructive !== false
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : ""
              }
            >
              {active.options.confirmLabel ?? "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  }

  const cancelPrompt = () => {
    active.resolve(null);
    setActive(null);
  };

  const submitPrompt = () => {
    const min = active.options.minLength ?? 0;
    if (min > 0 && value.length < min) {
      setError(`Must be at least ${min} characters.`);
      return;
    }
    active.resolve(value);
    setActive(null);
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) cancelPrompt();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{active.options.title}</DialogTitle>
          {active.options.description ? (
            <DialogDescription>{active.options.description}</DialogDescription>
          ) : null}
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitPrompt();
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Input
              autoFocus
              type={active.options.inputType ?? "text"}
              placeholder={active.options.placeholder}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError(null);
              }}
            />
            {error ? <p className="text-xs text-red-600">{error}</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={cancelPrompt}>
              {active.options.cancelLabel ?? "Cancel"}
            </Button>
            <Button type="submit">
              {active.options.confirmLabel ?? "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
