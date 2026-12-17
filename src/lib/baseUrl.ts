/**
 * URL pública do app: usa APP_URL se definido; na Vercel usa o domínio do
 * projeto; por último cai na origem da requisição ou no endereço local.
 */
export function appBaseUrl(fallbackOrigin?: string): string {
  const explicit = process.env.APP_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  return (fallbackOrigin || "http://127.0.0.1:3001").replace(/\/+$/, "");
}
