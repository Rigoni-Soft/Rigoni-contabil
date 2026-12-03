import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { criarAdminLocal, URL_LOCAL } from "../../../../../test-support/admin-supabase-local";
import { SupabaseSetorRepository } from "./setor.repository";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? URL_LOCAL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SENHA = "senha-de-teste-123";
const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";

const servico = criarAdminLocal(SERVICE_KEY);

const SETOR_VAZIO = "setor_vazio_389";
const SETOR_COM_GENTE = "setor_com_gente_389";
const usuarios: string[] = [];

async function entrar(email: string, senha: string): Promise<SupabaseClient> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
  });
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) throw new Error(`Falha ao autenticar ${email}: ${error.message}`);
  return supabase;
}

async function criarPessoa(
  apelido: string,
  papel: "funcionario" | "lider_setor",
  setor: string,
  desativado = false,
): Promise<string> {
  const email = `adm-389-${apelido}-${Date.now()}@teste.local`;
  const { data, error } = await servico.auth.admin.createUser({
    email,
    password: SENHA,
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`Falha ao criar ${email}: ${error?.message}`);
  usuarios.push(data.user.id);
  const agora = new Date().toISOString();
  const perfil = await servico.from("perfis").insert({
    id: data.user.id,
    nome: `Pessoa ${apelido}`,
    email,
    papel,
    setor,
    senha_trocada_em: agora,
    desativado_em: desativado ? agora : null,
  });
  if (perfil.error) throw new Error(`Falha ao salvar o perfil: ${perfil.error.message}`);
  return email;
}

let funcionarioDoAdm: string;

beforeAll(async () => {
  const { error } = await servico.from("setores").upsert([
    { slug: SETOR_VAZIO, nome: "Vazio389", ativo: false },
    { slug: SETOR_COM_GENTE, nome: "Gente389", ativo: true },
  ]);
  if (error) throw new Error(`Falha ao criar os Setores de teste: ${error.message}`);
  funcionarioDoAdm = await criarPessoa("do-adm", "funcionario", "administrativo");
  await criarPessoa("lider", "lider_setor", SETOR_COM_GENTE);
  await criarPessoa("ativo", "funcionario", SETOR_COM_GENTE);
  await criarPessoa("inativo", "funcionario", SETOR_COM_GENTE, true);
});

afterAll(async () => {
  for (const id of usuarios) await servico.auth.admin.deleteUser(id);
  await servico.from("setores").delete().in("slug", [SETOR_VAZIO, SETOR_COM_GENTE]);
});

describe("lista de Setores do ADM", () => {
  async function listarComo(email: string, senha = SENHA) {
    return new SupabaseSetorRepository(await entrar(email, senha)).listarComPessoas();
  }

  it("traz todos os Setores, com Líder e pessoas ativas, ignorando a conta desativada", async () => {
    const resultado = await listarComo(funcionarioDoAdm);

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    const porSlug = Object.fromEntries(resultado.value.map((s) => [s.slug, s]));
    expect(porSlug[SETOR_COM_GENTE]).toEqual({
      slug: SETOR_COM_GENTE,
      nome: "Gente389",
      ativo: true,
      recepcao: false,
      lider: "Pessoa lider",
      pessoasAtivas: 2,
    });
    expect(porSlug[SETOR_VAZIO]).toMatchObject({ ativo: false, lider: null, pessoasAtivas: 0 });
    expect(porSlug["recepcao"]?.recepcao).toBe(true);
  });

  it("não conta a conta de Admin nas pessoas ativas do Administrativo", async () => {
    const semAdmin = await servico
      .from("perfis")
      .select("id", { count: "exact", head: true })
      .eq("setor", "administrativo")
      .neq("papel", "admin")
      .is("desativado_em", null);

    const resultado = await listarComo(funcionarioDoAdm);

    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    const adm = resultado.value.find((setor) => setor.slug === "administrativo");
    expect(adm?.pessoasAtivas).toBe(semAdmin.count);
  });

  it.each([
    ["Admin", "admin@rigonicontabil.local", "admin123"],
    ["Líder de outro Setor", "lider.rh@rigonicontabil.local", "lider123"],
    ["Funcionário de outro Setor", "funcionario.sn@rigonicontabil.local", "func123"],
  ])("recusa %s no banco", async (_quem, email, senha) => {
    const resultado = await listarComo(email, senha);

    expect(!resultado.ok && resultado.error.code).toBe("FORBIDDEN");
  });

  it("recusa quem não tem sessão", async () => {
    const anonimo = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    const { error } = await anonimo.rpc("listar_setores_do_adm");

    expect(error?.code).toBe("42501");
  });

  it("não deixa nem o ADM escrever direto na tabela de Setores", async () => {
    const supabase = await entrar(funcionarioDoAdm, SENHA);

    const { error } = await supabase
      .from("setores")
      .update({ nome: "Outro389" })
      .eq("slug", SETOR_VAZIO);

    expect(error?.code).toBe("42501");
  });
});
