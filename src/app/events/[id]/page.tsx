import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import {
  addChild,
  addGuardian,
  addParticipant,
  removeChild,
  removeParticipant,
  removeResponsibility,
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

  const [{ data: event }, { data: participants }, { data: links }] = await Promise.all([
    supabase.from("events").select("*").eq("id", id).maybeSingle(),
    supabase.from("event_participants").select("id, name, profile_id").eq("event_id", id).order("name"),
    supabase
      .from("participant_responsibilities")
      .select("id, responsible_participant_id, dependent_participant_id")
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
  const children = people.filter((p) => guardiansOf(p.id).length > 0);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10">
      <div className="flex flex-col items-start gap-2">
        <h1 className="text-3xl font-bold">{event.name}</h1>
        <p className="text-muted-foreground">
          {event.event_date.split("-").reverse().join("/")}
          {event.description && ` · ${event.description}`}
        </p>
        {event.status === "open" && <CopyLink path={`/invite/${event.invite_token}`} />}
      </div>

      {failed && (
        <p role="alert" className="text-sm text-destructive">
          Não foi possível salvar. Confira as regras e tente de novo.
        </p>
      )}

      <Card>
        <CardHeader><CardTitle>Participantes ({people.length})</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-3">
          <ul className="divide-y">
            {people.map((person) => (
              <li key={person.id} className="flex items-center gap-2 py-2">
                <span className="break-all">{person.name}</span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {person.profile_id ? "com conta" : "sem conta"}
                </span>
                {canManage && (
                  <form action={removeParticipant.bind(null, id, person.id)}>
                    <Button type="submit" variant="ghost" size="sm">Remover</Button>
                  </form>
                )}
              </li>
            ))}
          </ul>
          {canManage && (
            <form action={addParticipant.bind(null, id)} className="flex gap-2">
              <Input name="name" aria-label="Nome do participante" placeholder="Nome" maxLength={80} required />
              <Button type="submit">Adicionar</Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Crianças e bebês</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-4">
          {children.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhuma criança cadastrada.</p>
          )}
          <ul className="divide-y">
            {children.map((child) => {
              const guardians = guardiansOf(child.id);
              const mine = isOpen && guardians.some((g) => g.responsible_participant_id === me?.id);
              const others = people.filter(
                (p) => p.profile_id && !guardians.some((g) => g.responsible_participant_id === p.id),
              );
              return (
                <li key={child.id} className="flex flex-col gap-2 py-3 text-sm">
                  <div className="flex items-center gap-2">
                    <strong className="break-all">{child.name}</strong>
                    {mine && (
                      <form action={removeChild.bind(null, id, child.id)} className="ml-auto">
                        <Button type="submit" variant="ghost" size="sm">Remover criança</Button>
                      </form>
                    )}
                  </div>
                  {guardians.map((guardian) => (
                    <div key={guardian.id} className="flex items-center gap-2 text-muted-foreground">
                      Responsável: {nameOf(guardian.responsible_participant_id)}
                      {mine && guardians.length > 1 && (
                        <form action={removeResponsibility.bind(null, id, guardian.id)} className="ml-auto">
                          <Button type="submit" variant="ghost" size="sm">Tirar</Button>
                        </form>
                      )}
                    </div>
                  ))}
                  {mine && others.length > 0 && (
                    <form action={addGuardian.bind(null, id, child.id)} className="flex flex-wrap gap-2">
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
            <form action={addChild.bind(null, id)} className="flex gap-2">
              <Input name="name" aria-label="Nome do seu filho ou filha" placeholder="Nome do seu filho(a)" maxLength={80} required />
              <Button type="submit">Adicionar</Button>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
