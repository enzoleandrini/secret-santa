import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
const dir = new URL("../supabase/migrations/", import.meta.url);
const db = new PGlite();
await db.exec(`
create role anon; create role authenticated; create schema auth;
create table auth.users(id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true),'')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
`);
for (const f of fs.readdirSync(dir).sort()) await db.exec(fs.readFileSync(new URL(f, dir), "utf8"));

// The checks share one database and build on each other, so they run in order.
const check = (label, ok) => test(label, () => assert.ok(ok));
const user = async (n) => (await db.query("insert into auth.users(email, raw_user_meta_data) values ($1,$2) returning id", [n + "@x.test", { name: n }])).rows[0].id;
const as = async (uid, sql, args = []) => {
  await db.exec(`set test.uid='${uid ?? ""}'; set role ${uid ? "authenticated" : "anon"}`);
  try { return { rows: (await db.query(sql, args)).rows }; }
  catch (e) { return { error: e.message }; }
  finally { await db.exec("reset role"); }
};

const [org, ana, bia, out] = [await user("Org"), await user("Ana"), await user("Bia"), await user("Fora")];
const ev = (await as(org, "select create_event('T','2026-12-31') id")).rows[0].id;
const token = (await as(org, "select invite_token t from events")).rows[0].t;
const pid = async (name) => (await db.query("select id from event_participants where event_id=$1 and name=$2", [ev, name])).rows[0]?.id;

check("anon cannot read events", !!(await as(null, "select * from events")).error);
check("anon cannot call get_invite", !!(await as(null, "select get_invite($1)", [token])).error);
check("outsider sees no event", (await as(out, "select * from events")).rows.length === 0);
check("outsider sees no participants", (await as(out, "select * from event_participants")).rows.length === 0);
check("outsider sees only own profile", (await as(out, "select * from profiles")).rows.length === 1);
await as(ana, "select join_event($1)", [token]);
await as(org, "insert into event_participants(event_id,name) values ($1,'Bia manual')", [ev]);
check("non organizer cannot add participant", !!(await as(ana, "insert into event_participants(event_id,name) values ($1,'x')", [ev])).error);
check("cannot set profile_id on insert", !!(await as(org, "insert into event_participants(event_id,name,profile_id) values ($1,'x',$2)", [ev, org])).error);
check("organizer cannot assign responsibility", !!(await as(org, "insert into participant_responsibilities(event_id,responsible_participant_id,dependent_participant_id) values ($1,$2,$3)", [ev, await pid("Org"), await pid("Bia manual")])).error);
check("draw blocked while someone lacks access", /participant_without_access/.test((await as(org, "select run_draw($1)", [ev])).error));
await as(bia, "select join_event($1,$2)", [token, await pid("Bia manual")]);
await as(ana, "select add_child($1,'Filho')", [ev]);
const child = await pid("Filho");
check("child cannot be claimed", !!(await as(out, "select join_event($1,$2)", [token, child])).error);
check("non guardian cannot add guardian", !!(await as(bia, "select add_guardian($1,$2)", [child, await pid("Bia manual")])).error);
check("guardian adds second guardian", !(await as(ana, "select add_guardian($1,$2)", [child, await pid("Bia manual")])).error);
check("organizer cannot remove guardian", (await as(org, "delete from participant_responsibilities returning id")).rows.length === 0);
check("non organizer cannot draw", !!(await as(ana, "select run_draw($1)", [ev])).error);
check("organizer draws", !(await as(org, "select run_draw($1)", [ev])).error);
const all = (await db.query("select * from draw_results")).rows;
check("4 results, no self draw, all drawn once", all.length === 4 && all.every(r => r.participant_id !== r.drawn_participant_id) && new Set(all.map(r => r.drawn_participant_id)).size === 4);
const seen = async (u) => (await as(u, "select * from draw_results")).rows.length;
check("organizer sees only own", await seen(org) === 1);
check("guardian 1 sees own + child", await seen(ana) === 2);
check("guardian 2 sees own + child", await seen(bia) === 2);
check("outsider sees none", await seen(out) === 0);
check("results cannot be changed", !!(await as(org, "delete from draw_results")).error && !!(await as(org, "update events set status='open'")).error);
check("no join after draw", !!(await as(out, "select join_event($1)", [token])).error);
check("no changes after draw", (await as(org, "delete from event_participants returning id")).rows.length === 0 && !!(await as(ana, "select add_child($1,'z')", [ev])).error && !!(await as(ana, "select remove_child($1)", [child])).error);
await as(ana, "update profiles set name='Ana Nova' where id=$1", [ana]);
check("renaming the profile renames the participant", !!(await pid("Ana Nova")));
check("cannot rename someone else", (await as(ana, "update profiles set name='x' where id=$1 returning id", [org])).rows.length === 0);
check("organizer can delete event", (await as(org, "delete from events returning id")).rows?.length === 1);
