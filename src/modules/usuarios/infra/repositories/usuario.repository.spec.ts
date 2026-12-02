import type { SupabaseClient } from "@supabase/supabase-js";

import { SupabaseUsuarioRepository } from "./usuario.repository";

function montar(linhas: unknown[]) {
  const registrados: string[] = [];
  const supabase = {
    from: () => ({ select: () => ({ in: async () => ({ data: linhas, error: null }) }) }),
  } as unknown as SupabaseClient;
  const repositorio = new SupabaseUsuarioRepository(supabase, {
    registrar: (...partes: string[]) => registrados.push(partes.join(" ")),
  });
  return { repositorio, registrados };
}

describe("SupabaseUsuarioRepository.listarNomesPorIds", () => {
  it("linha fora do formato falha alto e registra, em vez de virar o texto 'null'", async () => {
    const { repositorio, registrados } = montar([{ id: "a1", nome: null }]);

    const resultado = await repositorio.listarNomesPorIds(["a1"]);

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.message).toBe("Falha ao ler o nome dos usuários.");
    expect(registrados).toHaveLength(1);
  });

  it("devolve o mapa id → nome das linhas válidas", async () => {
    const { repositorio } = montar([{ id: "a1", nome: "Ana" }]);

    expect(await repositorio.listarNomesPorIds(["a1"])).toEqual({
      ok: true,
      value: new Map([["a1", "Ana"]]),
    });
  });
});
