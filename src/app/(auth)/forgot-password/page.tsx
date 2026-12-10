import Link from "next/link";
import { forgotPassword } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth/auth-form";

export default function ForgotPasswordPage() {
  return (
    <AuthForm title="Recuperar senha" submit="Enviar link" fields={["email"]} action={forgotPassword}>
      <Link href="/login" className="underline">Voltar</Link>
    </AuthForm>
  );
}
