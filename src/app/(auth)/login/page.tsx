import Link from "next/link";
import { login } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth/auth-form";

export default function LoginPage() {
  return (
    <AuthForm title="Entrar" submit="Entrar" fields={["email", "password"]} action={login}>
      <Link href="/signup" className="underline">Criar conta</Link>
      <Link href="/forgot-password" className="underline">Esqueci minha senha</Link>
    </AuthForm>
  );
}
