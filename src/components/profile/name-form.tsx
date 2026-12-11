"use client";

import { useActionState, useState } from "react";
import { updateName } from "@/app/profile/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function NameForm({ initialName }: { initialName: string }) {
  const [state, action, pending] = useActionState(updateName, {});
  const [name, setName] = useState(initialName);

  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm">
        Nome
        <Input name="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
      </label>
      {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      {state.message && <p role="status" className="text-sm">{state.message}</p>}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Salvando..." : "Salvar"}
      </Button>
    </form>
  );
}
