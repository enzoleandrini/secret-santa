import { redirect } from "next/navigation";
import { logout } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

// Per-user page: render on each request.
export const instant = false;

export default async function EventsPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-12">
      <h1 className="text-2xl font-semibold">Meus eventos</h1>
      <p className="text-muted-foreground">
        Olá, {String(data.claims.user_metadata?.name ?? data.claims.email)}!
        Os eventos chegam em breve.
      </p>
      <form action={logout}>
        <Button type="submit" variant="outline">Sair</Button>
      </form>
    </main>
  );
}
