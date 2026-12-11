"use client";

import { useActionState, useState } from "react";
import { createEvent } from "@/app/events/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function EventForm() {
  const [state, action, pending] = useActionState(createEvent, {});
  const [values, setValues] = useState({ name: "", date: "", description: "" });
  const bind = (key: keyof typeof values) => ({
    name: key,
    value: values[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      setValues({ ...values, [key]: event.target.value }),
  });

  return (
    <form action={action} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <label className="flex min-w-0 flex-col gap-1.5 text-sm">
        Nome
        <Input {...bind("name")} placeholder="Ano Novo 2027" maxLength={80} required />
      </label>
      <label className="flex min-w-0 flex-col gap-1.5 text-sm">
        Data
        <Input {...bind("date")} type="date" className="block appearance-none" required />
      </label>
      <label className="flex min-w-0 flex-col gap-1.5 text-sm sm:col-span-2">
        Descrição (opcional)
        <Input {...bind("description")} maxLength={500} />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">{state.error}</p>
      )}
      <Button type="submit" size="lg" disabled={pending} className="justify-self-start">
        {pending ? "Criando..." : "Criar evento"}
      </Button>
    </form>
  );
}
