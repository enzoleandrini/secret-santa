"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";

type Props = {
  action: () => Promise<void>;
  title: string;
  description: string;
  confirmLabel: string;
  label: string;
  className?: string;
  children?: React.ReactNode;
};

/** Asks before doing something that cannot be undone. */
export function ConfirmButton({ action, title, description, confirmLabel, label, className, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size={children ? "icon" : "sm"}
        className={className}
        aria-label={children ? label : undefined}
        onClick={() => dialog.current?.showModal()}
      >
        {children ?? label}
      </Button>
      <dialog
        ref={dialog}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border bg-card p-6 text-left text-base text-foreground shadow-xl backdrop:bg-black/40"
      >
        <h2 className="text-lg font-semibold break-words">{title}</h2>
        <p className="mt-2 text-muted-foreground">{description}</p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
          <form action={action}>
            <Button type="submit" variant="destructive" size="lg" className="w-full">
              {confirmLabel}
            </Button>
          </form>
          <Button type="button" variant="outline" size="lg" onClick={() => dialog.current?.close()}>
            Cancelar
          </Button>
        </div>
      </dialog>
    </>
  );
}
