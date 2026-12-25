/** Conta e link públicos de demonstração do INKFLOW. */
export const DEMO_EMAIL = "demo@inkflow.app";
export const DEMO_QUOTE_TOKEN = "demo";
/** Validade distante do link de demonstração. */
export const DEMO_VALID_UNTIL = "2099-12-31";

export const DEMO_READONLY_MESSAGE =
  "A conta de demonstração é somente leitura. Crie seu próprio estúdio para salvar alterações.";

export function isDemoEmail(email?: string | null): boolean {
  return (email ?? "").trim().toLowerCase() === DEMO_EMAIL;
}

export function isDemoQuoteToken(token?: string | null): boolean {
  return token === DEMO_QUOTE_TOKEN;
}
