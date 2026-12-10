import { resetPassword } from "@/app/auth/actions";
import { AuthForm } from "@/components/auth/auth-form";

export default function ResetPasswordPage() {
  return (
    <AuthForm title="Nova senha" submit="Salvar" fields={["newPassword"]} action={resetPassword} />
  );
}
