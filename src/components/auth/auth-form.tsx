"use client";

import { Gift } from "lucide-react";
import { useActionState, useState } from "react";
import type { FormState } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const FIELDS = {
  name: { label: "Nome", type: "text", autoComplete: "name" },
  email: { label: "E-mail", type: "email", autoComplete: "email" },
  password: { label: "Senha", type: "password", autoComplete: "current-password" },
  newPassword: { label: "Nova senha", type: "password", autoComplete: "new-password" },
} as const;

type Props = {
  title: string;
  submit: string;
  fields: (keyof typeof FIELDS)[];
  action: (state: FormState, form: FormData) => Promise<FormState>;
  children?: React.ReactNode;
};

export function AuthForm({ title, submit, fields, action, children }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  // Controlled so React does not clear the fields after a failed submit.
  const [values, setValues] = useState<Record<string, string>>({});

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-12">
      <Card>
        <CardHeader className="justify-items-center gap-3">
          <span className="rounded-full bg-primary/10 p-3 text-primary">
            <Gift className="size-6" />
          </span>
          <CardTitle className="text-xl">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="flex flex-col gap-4">
            {fields.map((key) => {
              const field = FIELDS[key];
              const inputName = key === "newPassword" ? "password" : key;
              return (
                <label key={key} className="flex flex-col gap-1.5 text-sm">
                  {field.label}
                  <Input
                    name={inputName}
                    type={field.type}
                    autoComplete={field.autoComplete}
                    value={values[inputName] ?? ""}
                    onChange={(event) =>
                      setValues({ ...values, [inputName]: event.target.value })
                    }
                    required
                  />
                </label>
              );
            })}
            {state.error && (
              <p role="alert" className="text-sm text-destructive">
                {state.error}
              </p>
            )}
            {state.message && (
              <p role="status" className="text-sm">
                {state.message}
              </p>
            )}
            <Button type="submit" size="lg" disabled={pending}>
              {pending ? "Aguarde..." : submit}
            </Button>
          </form>
        </CardContent>
        {children && (
          <CardFooter className="flex flex-col items-start gap-1 text-sm">
            {children}
          </CardFooter>
        )}
      </Card>
    </main>
  );
}
