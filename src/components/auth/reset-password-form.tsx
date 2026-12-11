"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { resetPassword } from "@/app/auth/actions";
import { AuthForm } from "./auth-form";

const subscribe = () => () => {};

export function ResetPasswordForm() {
  // The email link carries the session in the URL fragment, which only the browser sees.
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => "");
  const params = new URLSearchParams(hash.slice(1));

  return (
    <AuthForm
      title="Nova senha"
      submit="Salvar"
      fields={["newPassword"]}
      action={resetPassword}
      hidden={{
        access_token: params.get("access_token") ?? "",
        refresh_token: params.get("refresh_token") ?? "",
      }}
    >
      {params.has("error") && <p role="alert">Este link expirou. Peça um novo.</p>}
      <Link href="/forgot-password" className="underline">Pedir um novo link</Link>
    </AuthForm>
  );
}
