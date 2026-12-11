import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { logout } from "@/app/auth/actions";
import { NameForm } from "@/components/profile/name-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Meu perfil" };

// Per-user page: render on each request.
export const instant = false;

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("name, email")
    .eq("id", auth.claims.sub)
    .single();

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 px-4 py-10">
      <Card>
        <CardHeader><CardTitle className="text-xl">Meu perfil</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-4">
          <NameForm initialName={profile?.name ?? ""} />
          <label className="flex flex-col gap-1.5 text-sm">
            E-mail
            <Input value={profile?.email ?? ""} readOnly disabled />
          </label>
        </CardContent>
      </Card>
      <form action={logout} className="self-end">
        <Button type="submit" variant="outline">Sair</Button>
      </form>
    </main>
  );
}
