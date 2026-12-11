"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/server";

export async function updateName(_: FormState, form: FormData): Promise<FormState> {
  const name = z.string().trim().min(2, "Informe seu nome.").max(80).safeParse(form.get("name"));
  if (!name.success) return { error: name.error.issues[0].message };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");

  const { error } = await supabase.from("profiles").update({ name: name.data }).eq("id", auth.claims.sub);
  if (error) return { error: "Não foi possível salvar." };
  revalidatePath("/", "layout");
  return { message: "Nome salvo." };
}
