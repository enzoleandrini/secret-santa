import { CalendarDays } from "lucide-react";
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
      </p>
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card px-6 py-12 text-center">
        <CalendarDays className="size-8 text-primary" />
        <p className="font-medium">Nenhum evento ainda</p>
        <p className="text-sm text-muted-foreground">
          A criação de eventos chega em breve.
        </p>
      </div>
      <form action={logout} className="self-end">
        <Button type="submit" variant="outline">Sair</Button>
      </form>
    </main>
  );
}
