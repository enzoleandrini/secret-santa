"use client";

import { Eye, EyeOff, Gift } from "lucide-react";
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
  hidden?: Record<string, string>;
  children?: React.ReactNode;
};

export function AuthForm({ title, submit, fields, action, hidden, children }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  // Controlled so React does not clear the fields after a failed submit.
  const [values, setValues] = useState<Record<string, string>>({});

  const [showPassword, setShowPassword] = useState(false);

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
            {Object.entries(hidden ?? {}).map(([key, value]) => (
              <input key={key} type="hidden" name={key} value={value} />
            ))}
            {fields.map((key) => {
              const field = FIELDS[key];
              const inputName = key === "newPassword" ? "password" : key;
              const isPassword = field.type === "password";
              return (
                <div key={key} className="flex flex-col gap-1.5 text-sm">
                  <label htmlFor={inputName}>{field.label}</label>
                  <div className="relative">
                    <Input
                      id={inputName}
                      name={inputName}
                      type={isPassword && showPassword ? "text" : field.type}
                      autoComplete={field.autoComplete}
                      value={values[inputName] ?? ""}
                      onChange={(event) =>
                        setValues({ ...values, [inputName]: event.target.value })
                      }
                      className={isPassword ? "pr-10" : undefined}
                      required
                    />
                    {isPassword && (
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    )}
                  </div>
                </div>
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
          <CardFooter className="flex flex-col items-center gap-2 text-center text-sm">
            {children}
          </CardFooter>
        )}
      </Card>
    </main>
  );
}
