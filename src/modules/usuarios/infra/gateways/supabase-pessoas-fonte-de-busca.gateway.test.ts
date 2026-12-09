import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { Buscar } from "@/modules/busca/application/use-cases/buscar.use-case";
import { ListarPessoas } from "@/modules/usuarios/application/use-cases/listar-pessoas.use-case";
import { SupabaseSessaoGateway } from "@/modules/usuarios/infra/gateways/supabase-sessao.gateway";
import { SupabaseUsuarioRepository } from "@/modules/usuarios/infra/repositories/usuario.repository";

import { criarAdminLocal, URL_LOCAL } from "../../../../../test-support/admin-supabase-local";
import { exigirSupabaseLocal } from "../../../../../test-support/exigir-supabase-local";
import { SupabasePessoasFonteDeBusca } from "./supabase-pessoas-fonte-de-busca.gateway";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? URL_LOCAL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

exigirSupabaseLocal(SUPABASE_URL);

const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";
const servico = criarAdminLocal(SERVICE_KEY);
const marca = crypto.randomUUID().replaceAll("-", "").slice(0, 10);
const nome = `Conceição ${marca} Álvares`;
let idDaPessoa = "";

async function entrar(email: string, password: string): Promise<SupabaseClient> {
  const supabase = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Falha ao autenticar ${email}: ${error.message}`);
  return supabase;
}

const comoAdm = () => entrar("funcionario.adm@rigonicontabil.local", "func123");
const comoFuncionario = () => entrar("funcionario.sn@rigonicontabil.local", "func123");

const listar = (supabase: SupabaseClient, termo: string) =>
  new ListarPessoas(
    new SupabaseSessaoGateway(supabase),
    new SupabaseUsuarioRepository(supabase),
  ).execute({ termo });

async function buscar(supabase: SupabaseClient, termo: string) {
  const resultado = await new Buscar([new SupabasePessoasFonteDeBusca(supabase)]).execute(termo);
  if (!resultado.ok) throw new Error(resultado.error.message);
  return resultado.value.flatMap((grupo) => grupo.itens);
}

beforeAll(async () => {
  const email = `busca-${marca}@rigonicontabil.local`;
  const { data, error } = await servico.auth.admin.createUser({
    email,
    password: "senha-de-teste-123",
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`Falha ao criar conta de teste: ${error?.message}`);
  idDaPessoa = data.user.id;
  const perfil = await servico.from("perfis").insert({
    id: idDaPessoa,
    nome,
    email,
    papel: "funcionario",
    setor: "contabil",
    desativado_em: new Date().toISOString(),
  });
  if (perfil.error) throw new Error(perfil.error.message);
});

afterAll(async () => {
  await servico.auth.admin.deleteUser(idDaPessoa);
});

describe("fonte de pessoas da busca (integração)", () => {
  it("acha por várias palavras, sem acento nem caixa, inclusive quem está desativado", async () => {
    const itens = await buscar(await comoAdm(), `ALVARES conceicao ${marca}`);

    expect(itens).toEqual([
      { id: idDaPessoa, titulo: nome, dados: { setor: "contabil", papel: "funcionario" } },
    ]);
  });

  it("responde com o acesso de quem busca: Funcionário de outro Setor não a acha", async () => {
    expect(await buscar(await comoFuncionario(), marca)).toEqual([]);
  });

  it("sem sessão devolve falha, sem o detalhe do banco", async () => {
    const registro = jest.spyOn(console, "error").mockImplementation(() => {});
    const anonimo = createClient(SUPABASE_URL, ANON_KEY);

    const resultado = await new SupabasePessoasFonteDeBusca(anonimo).buscar({
      padroes: ["ana"],
      limite: 5,
    });

    expect(!resultado.ok && resultado.error.message).toBe("Falha ao buscar pessoas.");
    registro.mockRestore();
  });
});

describe("consulta de pessoas (integração)", () => {
  it("o ADM lê pessoas de outros Setores e filtra pelo termo", async () => {
    const resultado = await listar(await comoAdm(), `alvares ${marca}`);

    expect(resultado.ok && resultado.value.map((p) => [p.id, p.desativado])).toEqual([
      [idDaPessoa, true],
    ]);
  });

  it("o Funcionário comum é recusado", async () => {
    const resultado = await listar(await comoFuncionario(), "");

    expect(!resultado.ok && resultado.error.code).toBe("FORBIDDEN");
  });
});
