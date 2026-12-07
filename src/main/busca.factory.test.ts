import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { Buscar } from "@/modules/busca/application/use-cases/buscar.use-case";
import { ConsultaError } from "@/shared/errors/consulta.error";
import type { FonteDeBuscaPort } from "@/shared/kernel/busca";
import { err, ok } from "@/shared/kernel/result";

import { exigirSupabaseLocal } from "../../test-support/exigir-supabase-local";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

exigirSupabaseLocal(SUPABASE_URL);

async function sessaoDe(email: string, password: string): Promise<SupabaseClient> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Falha ao autenticar ${email}: ${error.message}`);
  return supabase;
}

function fonteDeTeste(supabase: SupabaseClient): FonteDeBuscaPort {
  return {
    tipo: "pessoa",
    async buscar({ padroes, limite }) {
      let consulta = supabase.from("perfis").select("id, nome").limit(limite);
      for (const padrao of padroes) consulta = consulta.filter("nome", "imatch", padrao);
      const { data, error } = await consulta;
      if (error) return err(new ConsultaError(error.message));
      return ok(data.map((perfil) => ({ id: String(perfil.id), titulo: String(perfil.nome) })));
    },
  };
}

describe("busca no banco (integração)", () => {
  let admin: SupabaseClient;
  let funcionario: SupabaseClient;

  beforeAll(async () => {
    admin = await sessaoDe("admin@rigonicontabil.local", "admin123");
    funcionario = await sessaoDe("funcionario.sn@rigonicontabil.local", "func123");
  });

  const encontrados = async (supabase: SupabaseClient, termo: string) => {
    const resultado = await new Buscar([fonteDeTeste(supabase)]).execute(termo);
    if (!resultado.ok) throw new Error(resultado.error.message);
    return resultado.value.flatMap((grupo) => grupo.itens);
  };

  it("a extensão unaccent responde pela função sem_acento", async () => {
    const { data, error } = await funcionario.rpc("sem_acento", { texto: "Ação Ímpar" });

    expect(error).toBeNull();
    expect(data).toBe("Acao Impar");
  });

  it("anônimo não executa a função", async () => {
    const anonimo = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    const { error } = await anonimo.rpc("sem_acento", { texto: "Ação" });

    expect(error).not.toBeNull();
  });

  it("a fonte responde com o acesso de quem busca (RLS)", async () => {
    expect(await encontrados(admin, "financeiro")).not.toEqual([]);
    expect(await encontrados(funcionario, "financeiro")).toEqual([]);
  });

  it.each(["%%%", "___", "***", "..."])("o curinga %p digitado não casa tudo", async (termo) => {
    const resultado = await new Buscar([fonteDeTeste(admin)]).execute(termo);

    expect(resultado).toEqual(ok([]));
  });
});
