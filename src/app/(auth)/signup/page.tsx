import Link from "next/link";
import { signup } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth/auth-form";

export default function SignupPage() {
  return (
    <AuthForm title="Criar conta" submit="Cadastrar" fields={["name", "email", "newPassword"]} action={signup}>
      <Link href="/login" className="underline">Já tenho conta</Link>
    </AuthForm>
  );
}
