import { authConfigProblems } from "@/lib/auth-config.mjs";

/** Checks the Supabase project this deployment points to. Returns no secrets. */
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const apikey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let problems: string[];

  try {
    const response = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: apikey! },
      cache: "no-store",
    });
    problems = response.ok
      ? authConfigProblems(await response.json())
      : [`Supabase answered ${response.status}.`];
  } catch {
    problems = ["Cannot reach Supabase."];
  }

  return Response.json(
    { ok: problems.length === 0, problems },
    { status: problems.length === 0 ? 200 : 503 },
  );
}
