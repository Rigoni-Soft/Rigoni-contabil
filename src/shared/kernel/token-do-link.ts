const BYTES_DO_TOKEN = 32;
export const FORMATO_DO_TOKEN = /^[A-Za-z0-9_-]{43}$/;

export const gerarToken = (): string =>
  Buffer.from(crypto.getRandomValues(new Uint8Array(BYTES_DO_TOKEN))).toString("base64url");

export async function hashDoToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function tokenDaSemente(semente: string, segredo: string): Promise<string> {
  const chave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(segredo),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mensagem = new TextEncoder().encode(`link-do-formulario:${semente}`);
  return Buffer.from(await crypto.subtle.sign("HMAC", chave, mensagem)).toString("base64url");
}
