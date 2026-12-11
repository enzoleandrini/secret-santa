"use server";

import { createClient as createPlainClient } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { takeReturnPath } from "@/lib/return-to";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; message?: string };

const email = z.email("Informe um e-mail válido.");
const password = z.string().min(8, "A senha precisa de pelo menos 8 caracteres.");
const name = z.string().trim().min(2, "Informe seu nome.").max(80);

async function callbackUrl() {
  const origin = (await headers()).get("origin");
  return `${origin}/auth/callback`;
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({ email, password: z.string().min(1, "Informe a senha.") })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return { error: "E-mail ou senha incorretos, ou e-mail não confirmado." };
  }
  redirect(await takeReturnPath());
}

export async function signup(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({ name, email, password })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { name: parsed.data.name },
      emailRedirectTo: await callbackUrl(),
    },
  });
  if (error?.code === "user_already_exists") {
    return { error: "Esse e-mail já tem conta. Use a opção Entrar." };
  }
  if (error) {
    console.error("signup failed", error.code, error.status, error.message);
    return {
      error: `Não foi possível criar a conta (código: ${error.code ?? error.status}).`,
    };
  }
  // With email confirmation turned off, the account is already signed in.
  if (data.session) redirect(await takeReturnPath());
  return { message: "Enviamos um link de confirmação para o seu e-mail." };
}

export async function forgotPassword(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const parsed = email.safeParse(form.get("email"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  // Implicit flow, so the link also works in a different browser or phone
  // than the one that asked for it.
  const supabase = createPlainClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { flowType: "implicit", persistSession: false } },
  );
  const origin = (await headers()).get("origin");
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${origin}/reset-password`,
  });
  if (error?.code === "over_email_send_rate_limit") {
    return { error: "Muitos e-mails seguidos. Tente de novo em uma hora." };
  }
  if (error) return { error: "Não foi possível enviar agora. Tente mais tarde." };
  return { message: "Se o e-mail tiver conta, você receberá um link. Olhe também o spam." };
}

export async function resetPassword(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const parsed = password.safeParse(form.get("password"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const access_token = String(form.get("access_token") ?? "");
  const refresh_token = String(form.get("refresh_token") ?? "");
  if (access_token && refresh_token) {
    const { error } = await supabase.auth.setSession({ access_token, refresh_token });
    if (error) return { error: "Este link expirou. Peça um novo." };
  }
  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  if (error?.code === "same_password") {
    return { error: "Use uma senha diferente da anterior." };
  }
  if (error) return { error: "Não foi possível alterar a senha. Peça um novo link." };
  redirect("/events");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
