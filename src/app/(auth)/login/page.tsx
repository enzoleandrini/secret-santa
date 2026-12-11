import Link from "next/link";
import { login } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth/auth-form";
import { buttonVariants } from "@/components/ui/button";
import { PASSWORD_RECOVERY_ENABLED } from "@/lib/features";

export default function LoginPage() {
  return (
    <AuthForm title="Entrar" submit="Entrar" fields={["email", "password"]} action={login}>
      {PASSWORD_RECOVERY_ENABLED ? (
        <Link href="/forgot-password" className="text-muted-foreground hover:text-primary">
          Esqueci minha senha
        </Link>
      ) : (
        <span aria-disabled="true" className="cursor-not-allowed text-muted-foreground/60">
          Esqueceu a senha? Fale com o organizador.
        </span>
      )}
      <span className="mt-2 text-muted-foreground">Ainda não tem conta?</span>
      <Link href="/signup" className={buttonVariants({ variant: "outline", size: "lg", className: "w-full" })}>
        Criar conta
      </Link>
    </AuthForm>
  );
}
