// Sonda de alcance: o Supabase local responde no host?
// Container no ar sem porta publicada (docker ps mostra só `5432/tcp`) deixa a integração e o e2e
// estourando timeout de hook, sem apontar a causa. Rodar isto antes poupa os minutos da rodada.
export async function avisoDeSupabaseInacessivel(url = "http://127.0.0.1:54321") {
  try {
    await fetch(`${url}/auth/v1/health`, { signal: AbortSignal.timeout(5000) });
    return undefined;
  } catch {
    return `o Supabase local não responde em ${url}. Se o \`docker ps\` mostra os containers sem porta publicada, rode \`npx supabase stop\` e \`npx supabase start\`; se estão parados, \`npx supabase start\`.`;
  }
}
