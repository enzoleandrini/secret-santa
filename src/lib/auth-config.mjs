/**
 * Compares Supabase's public auth settings with what the app needs today
 * (no custom SMTP, so sign up must work without sending email).
 */
export function authConfigProblems(settings) {
  const problems = [];
  if (!settings.external?.email) problems.push("Email provider is disabled.");
  if (settings.disable_signup) problems.push("New sign ups are disabled.");
  if (!settings.mailer_autoconfirm) problems.push("Confirm email is on, but there is no SMTP.");
  return problems;
}
