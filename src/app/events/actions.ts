"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/server";

const id = z.guid();

export async function createEvent(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({
      name: z.string().trim().min(1, "Informe o nome do evento.").max(80),
      date: z.iso.date("Informe a data."),
      description: z.string().trim().max(500, "Descrição muito longa."),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_event", {
    p_name: parsed.data.name,
    p_date: parsed.data.date,
    p_description: parsed.data.description,
  });
  if (error) return { error: "Não foi possível criar o evento." };
  redirect(`/events/${data}`);
}

/** Row level security decides who may run these; failures are only reported. */
function finish(eventId: string, failed: boolean): never {
  revalidatePath(`/events/${eventId}`);
  redirect(`/events/${eventId}${failed ? "?error=1" : ""}`);
}

export async function addParticipant(eventId: string, form: FormData) {
  const event = id.parse(eventId);
  const name = z.string().trim().min(1).max(80).safeParse(form.get("name"));
  if (!name.success) finish(event, true);

  const supabase = await createClient();
  const { error } = await supabase
    .from("event_participants")
    .insert({ event_id: event, name: name.data });
  finish(event, !!error);
}

export async function removeParticipant(eventId: string, participantId: string) {
  const event = id.parse(eventId);
  const supabase = await createClient();
  const { error } = await supabase
    .from("event_participants")
    .delete()
    .eq("event_id", event)
    .eq("id", id.parse(participantId));
  finish(event, !!error);
}

export async function addChild(eventId: string, form: FormData) {
  const event = id.parse(eventId);
  const name = z.string().trim().min(1).max(80).safeParse(form.get("name"));
  if (!name.success) finish(event, true);

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_child", { p_event: event, p_name: name.data });
  finish(event, !!error);
}

export async function addGuardian(eventId: string, childId: string, form: FormData) {
  const event = id.parse(eventId);
  const guardian = id.safeParse(form.get("guardian"));
  if (!guardian.success) finish(event, true);

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_guardian", {
    p_child: id.parse(childId),
    p_guardian: guardian.data,
  });
  finish(event, !!error);
}

export async function removeChild(eventId: string, childId: string) {
  const event = id.parse(eventId);
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_child", { p_child: id.parse(childId) });
  finish(event, !!error);
}

export async function removeResponsibility(eventId: string, responsibilityId: string) {
  const event = id.parse(eventId);
  const supabase = await createClient();
  const { error } = await supabase
    .from("participant_responsibilities")
    .delete()
    .eq("event_id", event)
    .eq("id", id.parse(responsibilityId));
  finish(event, !!error);
}

export async function joinEvent(token: string, form: FormData) {
  const invite = id.parse(token);
  const participant = id.safeParse(form.get("participant"));

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("join_event", {
    p_token: invite,
    p_participant: participant.success ? participant.data : null,
  });
  if (error) redirect(`/invite/${invite}?error=1`);
  redirect(`/events/${data}`);
}

export async function runDraw(eventId: string) {
  const event = id.parse(eventId);
  const supabase = await createClient();
  const { error } = await supabase.rpc("run_draw", { p_event: event });
  finish(event, !!error);
}

export async function deleteEvent(eventId: string) {
  const event = id.parse(eventId);
  const supabase = await createClient();
  const { data, error } = await supabase.from("events").delete().eq("id", event).select("id");
  if (error || data.length === 0) finish(event, true);
  revalidatePath("/events");
  redirect("/events");
}
