import assert from "node:assert/strict";
import { test } from "node:test";
import { authConfigProblems } from "../src/lib/auth-config.mjs";

const good = { external: { email: true }, disable_signup: false, mailer_autoconfirm: true };

test("accepts the expected settings", () => {
  assert.deepEqual(authConfigProblems(good), []);
});

test("reports a disabled email provider", () => {
  const problems = authConfigProblems({ ...good, external: { email: false } });
  assert.deepEqual(problems, ["Email provider is disabled."]);
});

test("reports closed sign ups and email confirmation without SMTP", () => {
  const problems = authConfigProblems({ ...good, disable_signup: true, mailer_autoconfirm: false });
  assert.equal(problems.length, 2);
});
