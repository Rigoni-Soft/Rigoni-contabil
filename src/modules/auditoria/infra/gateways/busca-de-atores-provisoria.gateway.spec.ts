import type { SupabaseClient } from "@supabase/supabase-js";

import { BuscaDeAtoresProvisoriaGateway } from "./busca-de-atores-provisoria.gateway";

function montar(resposta: { data: unknown; error: { message: string } | null }) {
  const supabase = {
    from: () => ({ select: () => ({ order: async () => resposta }) }),
  } as unknown as SupabaseClient;
  return new BuscaDeAtoresProvisoriaGateway(supabase);
}

describe("BuscaDeAtoresProvisoriaGateway", () => {
  let registro: jest.SpyInstance;

  beforeEach(() => {
    registro = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => registro.mockRestore());

  it.each([
    ["erro do banco", { data: null, error: { message: 'permission denied for "perfis"' } }],
    [
      "linha fora do formato",
      { data: [{ id: "a1", nome: null, setor: "contabil", papel: "admin" }], error: null },
    ],
  ])("%s: registra o detalhe e devolve mensagem genérica", async (_caso, resposta) => {
    const resultado = await montar(resposta).buscar("ana");

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.error.code).toBe("CONSULTA_ERROR");
      expect(resultado.error.message).toBe("Falha ao buscar atores.");
    }
    expect(registro).toHaveBeenCalledTimes(1);
  });
});
