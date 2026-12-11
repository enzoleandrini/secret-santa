import Link from "next/link";
import { redirect } from "next/navigation";
import { forgotPassword } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth/auth-form";
import { PASSWORD_RECOVERY_ENABLED } from "@/lib/features";

export default function ForgotPasswordPage() {
  if (!PASSWORD_RECOVERY_ENABLED) redirect("/login");

  return (
    <AuthForm title="Recuperar senha" submit="Enviar link" fields={["email"]} action={forgotPassword}>
      <Link href="/login" className="underline">Voltar</Link>
    </AuthForm>
  );
}
