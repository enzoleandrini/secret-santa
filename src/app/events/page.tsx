import { CalendarDays, Trash2 } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "@/app/auth/actions";
import { deleteEvent } from "@/app/events/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { EventForm } from "@/components/events/event-form";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

// Per-user page: render on each request.
export const instant = false;

export default async function EventsPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");

  const { data: events, error } = await supabase
    .from("events")
    .select("id, name, event_date, created_by")
    .order("event_date");

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Meus eventos</h1>
        <form action={logout}>
          <Button type="submit" variant="outline">Sair</Button>
        </form>
      </div>

      <details className="group rounded-xl border bg-card">
        <summary className="cursor-pointer list-none p-4 font-medium text-primary">
          + Novo evento
        </summary>
        <div className="border-t p-4"><EventForm /></div>
      </details>

      {error && <p role="alert" className="text-destructive">Não foi possível carregar os eventos.</p>}
      {events?.length === 0 && <p className="text-muted-foreground">Você ainda não tem eventos.</p>}
      <ul className="flex flex-col gap-3">
        {events?.map((event) => (
          <li key={event.id} className="flex items-center gap-1 rounded-xl border bg-card pr-2 hover:border-primary">
            <Link href={`/events/${event.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-4">
              <CalendarDays className="size-6 shrink-0 text-primary" />
              <span className="flex min-w-0 flex-col">
                <span className="font-medium break-words">{event.name}</span>
                <span className="text-sm text-muted-foreground">
                  {event.event_date.split("-").reverse().join("/")}
                </span>
              </span>
            </Link>
            {event.created_by === auth.claims.sub && (
              <ConfirmButton
                action={deleteEvent.bind(null, event.id)}
                label={`Excluir ${event.name}`}
                title={`Excluir "${event.name}"?`}
                description="O evento, os participantes e o resultado somem para todos. Não dá para desfazer."
                confirmLabel="Sim, excluir"
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="size-5" />
              </ConfirmButton>
            )}
          </li>
        ))}
      </ul>

    </main>
  );
}
