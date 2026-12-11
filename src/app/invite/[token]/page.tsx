import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { joinEvent } from "@/app/events/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

type Invite = {
  event_id: string;
  name: string;
  status: string;
  joined: boolean;
  unclaimed: { id: string; name: string }[];
};

export default async function InvitePage({ params, searchParams }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  const { error } = await searchParams;
  if (!z.guid().safeParse(token).success) notFound();

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");

  const { data } = await supabase.rpc("get_invite", { p_token: token });
  const invite = data as Invite | null;
  if (!invite) notFound();

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-12">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">{invite.name}</CardTitle>
          <CardDescription>Convite para o amigo secreto. Toque em Participar.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {error && <p role="alert" className="text-sm text-destructive">Não foi possível entrar.</p>}
          {invite.joined ? (
            <Link href={`/events/${invite.event_id}`} className={buttonVariants()}>Abrir evento</Link>
          ) : invite.status !== "open" ? (
            <p>O sorteio já foi feito, não dá mais para entrar.</p>
          ) : (
            <form action={joinEvent.bind(null, token)} className="flex flex-col gap-3">
              {invite.unclaimed.length > 0 && (
                <label className="flex flex-col gap-1.5 text-sm">
                  Seu nome já está na lista?
                  <select name="participant" className="h-11 rounded-md border border-input bg-card px-2 text-base">
                    <option value="">Não, quero entrar como novo</option>
                    {invite.unclaimed.map((p) => (
                      <option key={p.id} value={p.id}>Sim, sou {p.name}</option>
                    ))}
                  </select>
                </label>
              )}
              <Button type="submit" size="lg">Participar</Button>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
