import { createClient } from "@supabase/supabase-js";

import { SupabaseSetorRepository } from "./setor.repository";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

describe("SupabaseSetorRepository", () => {
  it("lê todos os Setores com nome, ativo e recepção, como usuário autenticado", async () => {
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const { error } = await supabase.auth.signInWithPassword({
      email: "funcionario.sn@rigonicontabil.local",
      password: "func123",
    });
    expect(error).toBeNull();

    const resultado = await new SupabaseSetorRepository(supabase).listarTodos();

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    const porSlug = Object.fromEntries(resultado.value.map((s) => [s.slug, s]));
    expect(porSlug["simples_nacional"]).toEqual({
      slug: "simples_nacional",
      nome: "Simples Nacional",
      ativo: true,
      recepcao: false,
    });
    expect(porSlug["recepcao"]?.recepcao).toBe(true);
    expect(resultado.value.filter((s) => s.recepcao && s.ativo)).toHaveLength(1);
  });
});
