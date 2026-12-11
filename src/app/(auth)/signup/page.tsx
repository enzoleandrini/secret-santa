import Link from "next/link";
import { signup } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth/auth-form";
import { buttonVariants } from "@/components/ui/button";

export default function SignupPage() {
  return (
    <AuthForm title="Criar conta" submit="Cadastrar" fields={["name", "email", "newPassword"]} action={signup}>
      <span className="text-muted-foreground">Já tem uma conta?</span>
      <Link href="/login" className={buttonVariants({ variant: "outline", size: "lg", className: "w-full" })}>
        Entrar
      </Link>
    </AuthForm>
  );
}
