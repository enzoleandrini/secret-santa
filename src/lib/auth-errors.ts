const SIGNUP_ERRORS: Record<string, string> = {
  user_already_exists: "Esse e-mail já tem conta. Use a opção Entrar.",
  weak_password: "Escolha uma senha mais forte.",
  over_email_send_rate_limit: "Muitos cadastros seguidos. Tente de novo em uma hora.",
  email_provider_disabled: "O cadastro está desativado. Avise o organizador.",
};

export function signupError(code: string) {
  return SIGNUP_ERRORS[code] ?? `Não foi possível criar a conta (código: ${code}).`;
}
