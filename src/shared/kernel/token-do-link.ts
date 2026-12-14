const BYTES_DO_TOKEN = 32;
export const FORMATO_DO_TOKEN = /^[A-Za-z0-9_-]{43}$/;

const emBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

export const gerarToken = (): string =>
  emBase64Url(crypto.getRandomValues(new Uint8Array(BYTES_DO_TOKEN)));

export async function hashDoToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
