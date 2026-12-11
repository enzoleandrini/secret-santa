import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import {
  addChild,
  addGuardian,
  addParticipant,
  deleteEvent,
  removeChild,
  removeParticipant,
  removeResponsibility,
  runDraw,
} from "@/app/events/actions";
import { CopyLink } from "@/components/events/copy-link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

const selectClass = "h-9 rounded-md border border-input bg-card px-2 text-sm";

export default async function EventPage({ params, searchParams }: PageProps<"/events/[id]">) {
  const { id } = await params;
  const { error: failed } = await searchParams;
  if (!z.guid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");

  const [{ data: event }, { data: participants }, { data: links }, { data: results }] = await Promise.all([
    supabase.from("events").select("*").eq("id", id).maybeSingle(),
    supabase.from("event_participants").select("id, name, profile_id").eq("event_id", id).order("name"),
    supabase
      .from("participant_responsibilities")
      .select("id, responsible_participant_id, dependent_participant_id")
      .eq("event_id", id),
    // Row level security returns only your own and your children's results.
    supabase
      .from("draw_results")
      .select("participant_id, drawn_participant_id")
      .eq("event_id", id),
  ]);
  if (!event) notFound();

  const people = participants ?? [];
  const responsibilities = links ?? [];
  const canManage = event.created_by === auth.claims.sub && event.status === "open";
  const me = people.find((p) => p.profile_id === auth.claims.sub);
  const isOpen = event.status === "open";
  const nameOf = (participantId: string) => people.find((p) => p.id === participantId)?.name;
  const guardiansOf = (childId: string) =>
    responsibilities.filter((r) => r.dependent_participant_id === childId);

  // Yours first, then the children in name order (the order of `people`).
  const position = (participantId: string) =>
    participantId === me?.id ? -1 : people.findIndex((p) => p.id === participantId);
  const myResults = (results ?? []).sort(
    (a, b) => position(a.participant_id) - position(b.participant_id),
  );
  const withoutAccess = people.filter(
    (p) =>
      !p.profile_id &&
      !guardiansOf(p.id).some((g) =>
        people.some((x) => x.id === g.responsible_participant_id && x.profile_id),
      ),
  );
  const canDraw = people.length >= 3 && withoutAccess.length === 0;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold break-words">{event.name}</h1>
        <p className="text-muted-foreground">
          {event.event_date.split("-").reverse().join("/")}
          {event.description && ` · ${event.description}`}
        </p>
      </div>

      {failed && (
        <p role="alert" className="text-sm text-destructive">
          Não foi possível salvar. Confira as regras e tente de novo.
        </p>
      )}

      {event.status === "drawn" && (
        <Card>
          <CardHeader><CardTitle>Resultado</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-3">
            {myResults.length === 0 && <p>Você não participou deste sorteio.</p>}
            {myResults.map((result) => (
              <details key={result.participant_id} className="rounded-lg border p-3">
                <summary className="cursor-pointer font-medium">
                  {result.participant_id === me?.id
                    ? "Ver quem você tirou"
                    : `Ver quem ${nameOf(result.participant_id)} tirou`}
                </summary>
                <p className="mt-2 text-2xl font-bold break-all text-primary">
                  {nameOf(result.drawn_participant_id)}
                </p>
              </details>
            ))}
          </CardContent>
        </Card>
      )}

      {isOpen && (
        <Card>
          <CardHeader><CardTitle>1. Convidar</CardTitle></CardHeader>
          <CardContent className="flex flex-col items-start gap-3 text-sm">
            <p className="text-muted-foreground">Mande o link no grupo da família.</p>
            <CopyLink path={`/invite/${event.invite_token}`} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{isOpen ? "2. Quem participa" : "Quem participa"} ({people.length})</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ul className="divide-y">
            {people.map((person) => {
              const guardians = guardiansOf(person.id);
              const isChild = guardians.length > 0;
              const mine = isOpen && guardians.some((g) => g.responsible_participant_id === me?.id);
              const others = people.filter(
                (p) => p.profile_id && !guardians.some((g) => g.responsible_participant_id === p.id),
              );
              return (
                <li key={person.id} className="flex flex-col gap-2 py-3">
                  <div className="flex items-center gap-2">
                    <span className="break-all">{person.name}</span>
                    {isChild && (
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">Criança</span>
                    )}
                    {person.profile_id === event.created_by && (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">Organizador</span>
                    )}
                    {mine ? (
                      <form action={removeChild.bind(null, id, person.id)} className="ml-auto">
                        <Button type="submit" variant="ghost" size="sm">Remover</Button>
                      </form>
                    ) : (
                      canManage && (
                        <form action={removeParticipant.bind(null, id, person.id)} className="ml-auto">
                          <Button type="submit" variant="ghost" size="sm">Remover</Button>
                        </form>
                      )
                    )}
                  </div>
                  {guardians.map((guardian) => (
                    <div key={guardian.id} className="flex items-center gap-2 text-sm text-muted-foreground">
                      Responsável: {nameOf(guardian.responsible_participant_id)}
                      {mine && guardians.length > 1 && (
                        <form action={removeResponsibility.bind(null, id, guardian.id)} className="ml-auto">
                          <Button type="submit" variant="ghost" size="sm">Tirar</Button>
                        </form>
                      )}
                    </div>
                  ))}
                  {mine && others.length > 0 && (
                    <form action={addGuardian.bind(null, id, person.id)} className="flex flex-wrap gap-2">
                      <select name="guardian" aria-label="Outro responsável" className={selectClass} required defaultValue="">
                        <option value="" disabled>Outro responsável</option>
                        {others.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                      <Button type="submit" variant="outline">Adicionar</Button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>

          {isOpen && me && (
            <form action={addChild.bind(null, id)} className="flex flex-col gap-1.5 text-sm">
              <label htmlFor="child">Adicionar meu filho(a)</label>
              <div className="flex gap-2">
                <Input id="child" name="name" placeholder="Nome da criança" maxLength={80} required />
                <Button type="submit">Adicionar</Button>
              </div>
            </form>
          )}
          {canManage && (
            <form action={addParticipant.bind(null, id)} className="flex flex-col gap-1.5 text-sm">
              <label htmlFor="adult">Adicionar um adulto pelo nome</label>
              <div className="flex gap-2">
                <Input id="adult" name="name" placeholder="Nome" maxLength={80} required />
                <Button type="submit" variant="outline">Adicionar</Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {canManage && (
        <Card>
          <CardHeader><CardTitle>3. Sortear</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            {people.length < 3 && <p>São necessários pelo menos 3 participantes.</p>}
            {withoutAccess.length > 0 && (
              <p>
                Falta criar conta ou ter responsável:{" "}
                <strong>{withoutAccess.map((p) => p.name).join(", ")}</strong>
              </p>
            )}
            <form action={runDraw.bind(null, id)} className="flex flex-col items-start gap-3">
              <label className="flex items-center gap-2">
                <input type="checkbox" required disabled={!canDraw} />
                Todos já entraram. O sorteio não pode ser desfeito.
              </label>
              <Button type="submit" size="lg" disabled={!canDraw}>Sortear</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {event.created_by === auth.claims.sub && (
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">Excluir evento</summary>
          <form action={deleteEvent.bind(null, id)} className="mt-3 flex flex-col items-start gap-3">
            <label className="flex items-center gap-2">
              <input type="checkbox" required />
              Apagar o evento, os participantes e o resultado para todos.
            </label>
            <Button type="submit" variant="destructive">Excluir de vez</Button>
          </form>
        </details>
      )}
    </main>
  );
}
