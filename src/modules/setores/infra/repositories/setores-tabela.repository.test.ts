import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Client } from "pg";

import { criarAdminLocal } from "../../../../../test-support/admin-supabase-local";
import {
  criarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const DATABASE_URL =
  process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";

const servico = criarAdminLocal(SERVICE_KEY);

const SETORES_ATUAIS: Record<string, string> = {
  administrativo: "Administrativo",
  condominios: "Condomínios",
  contabil: "Contábil",
  financeiro: "Financeiro",
  recepcao: "Recepção",
  rh: "RH",
  simples_nacional: "Simples Nacional",
  societario: "Societário",
  tributario: "Tributário",
};

async function consultar<T>(sql: string): Promise<T[]> {
  const conexao = new Client({ connectionString: DATABASE_URL });
  await conexao.connect();
  try {
    return (await conexao.query(sql)).rows as T[];
  } finally {
    await conexao.end();
  }
}

async function como(email: string, senha: string): Promise<SupabaseClient> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) throw new Error(`Falha ao autenticar ${email}: ${error.message}`);
  return supabase;
}

const CNPJ_DE_TESTE = "11444777009386";
const SLUG_DE_TESTE = "setor_de_teste_386";

const removerSetorDeTeste = () => servico.from("setores").delete().eq("slug", SLUG_DE_TESTE);

describe("Setor como tabela", () => {
  beforeEach(async () => {
    await removerClientesDeTeste([CNPJ_DE_TESTE]);
  });

  afterEach(async () => {
    await removerSetorDeTeste();
    await removerClientesDeTeste([CNPJ_DE_TESTE]);
  });

  it("semeia os 9 Setores com os slugs e nomes de antes, todos ativos, só a recepção marcada", async () => {
    const { data, error } = await servico
      .from("setores")
      .select("slug, nome, ativo, recepcao")
      .order("slug");

    expect(error).toBeNull();
    const semeados = (data ?? []).filter((s) => s.slug in SETORES_ATUAIS);
    expect(semeados.map((s) => [s.slug, s.nome])).toEqual(
      Object.entries(SETORES_ATUAIS).sort(([a], [b]) => a.localeCompare(b)),
    );
    expect(semeados.every((s) => s.ativo)).toBe(true);
    expect(semeados.filter((s) => s.recepcao).map((s) => s.slug)).toEqual(["recepcao"]);
  });

  it("preserva as linhas que apontam para Setor: o perfil do admin e do funcionário seguem no Setor de antes", async () => {
    const { data, error } = await servico
      .from("perfis")
      .select("email, setor")
      .in("email", ["admin@rigonicontabil.local", "funcionario.sn@rigonicontabil.local"]);

    expect(error).toBeNull();
    const porEmail = Object.fromEntries((data ?? []).map((p) => [p.email, p.setor]));
    expect(porEmail["admin@rigonicontabil.local"]).toBe("administrativo");
    expect(porEmail["funcionario.sn@rigonicontabil.local"]).toBe("simples_nacional");
  });

  it("recusa Setor inexistente numa coluna que referencia a tabela", async () => {
    const { error } = await servico.from("tipos_de_envio_do_setor").insert({
      setor: "nao_existe",
      tipo: "das",
    });

    expect(error?.code).toBe("23503");
  });

  it("responde setores_de_contato como view: Setores ativos mais a URA", async () => {
    const { data, error } = await servico.from("setores_de_contato").select("slug, rotulo");

    expect(error).toBeNull();
    const slugs = (data ?? []).map((s) => s.slug).sort();
    expect(slugs).toEqual(expect.arrayContaining([...Object.keys(SETORES_ATUAIS), "ura"]));
    expect(data?.find((s) => s.slug === "ura")?.rotulo).toBe("URA");
  });

  it("recusa escrita pela Data API na view setores_de_contato", async () => {
    const anonimo = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const admin = await como("admin@rigonicontabil.local", "admin123");

    for (const cliente of [anonimo, admin]) {
      const { error } = await cliente
        .from("setores_de_contato")
        .insert({ slug: "intruso", rotulo: "Intruso" });

      expect(error).not.toBeNull();
    }

    const [privilegios] = await consultar<{ escrita: boolean }>(
      `select bool_or(has_table_privilege(papel, 'public.setores_de_contato', priv)) as escrita
         from unnest(array['anon', 'authenticated']) papel,
              unnest(array['INSERT', 'UPDATE', 'DELETE']) priv`,
    );
    expect(privilegios.escrita).toBe(false);
  });

  it("liga Contato à URA e a Setor existente, e recusa Setor que não existe", async () => {
    const clienteId = await criarClienteDeTeste(CNPJ_DE_TESTE, "simples_nacional");
    const { data: contato, error: erroContato } = await servico
      .from("cliente_contatos")
      .insert({
        id: crypto.randomUUID(),
        cliente_id: clienteId,
        nome: "Contato de Teste",
        telefone: "11999990000",
        dono_setor: "simples_nacional",
      })
      .select("id")
      .single();
    expect(erroContato).toBeNull();

    const { data: ligados } = await servico
      .from("cliente_contato_setores")
      .select("setor")
      .eq("contato_id", contato!.id);
    expect((ligados ?? []).map((l) => l.setor)).toContain("ura");

    const { data: daView } = await servico.from("setores_de_contato").select("slug");
    const slugsDaView = (daView ?? []).map((s) => s.slug);
    for (const ligado of ligados ?? []) expect(slugsDaView).toContain(ligado.setor);

    const { error: inexistente } = await servico
      .from("cliente_contato_setores")
      .insert({ contato_id: contato!.id, setor: "nao_existe" });
    expect(inexistente?.code).toBe("23503");

    const { error: valido } = await servico
      .from("cliente_contato_setores")
      .insert({ contato_id: contato!.id, setor: "financeiro" });
    expect(valido).toBeNull();
  });

  it("recusa uma segunda recepção ativa", async () => {
    const { error } = await servico
      .from("setores")
      .insert({ slug: SLUG_DE_TESTE, nome: "Segunda Recepção", recepcao: true });

    expect(error?.code).toBe("23505");
  });

  it("recusa nome repetido sem diferenciar acento nem caixa, inclusive de Setor inativo", async () => {
    const { error: comAcento } = await servico
      .from("setores")
      .insert({ slug: SLUG_DE_TESTE, nome: "CONTABIL" });
    expect(comAcento?.code).toBe("23505");

    const { error: criado } = await servico
      .from("setores")
      .insert({ slug: SLUG_DE_TESTE, nome: "Inativo Teste", ativo: false });
    expect(criado).toBeNull();

    const { error: contraInativo } = await servico
      .from("setores")
      .insert({ slug: `${SLUG_DE_TESTE}_b`, nome: "inatívo teste" });
    expect(contraInativo?.code).toBe("23505");
  });

  it("responde 'este Setor é a recepção?' só para a recepção ativa", async () => {
    const recepcao = await servico.rpc("setor_e_recepcao", { p_setor: "recepcao" });
    const outro = await servico.rpc("setor_e_recepcao", { p_setor: "rh" });
    const inexistente = await servico.rpc("setor_e_recepcao", { p_setor: "nao_existe" });

    expect(recepcao.data).toBe(true);
    expect(outro.data).toBe(false);
    expect(inexistente.data).toBe(false);
  });

  it("não aceita escrita direta de usuário autenticado na tabela", async () => {
    const admin = await como("admin@rigonicontabil.local", "admin123");

    const inserir = await admin
      .from("setores")
      .insert({ slug: SLUG_DE_TESTE, nome: "Escrita Direta" });
    const atualizar = await admin.from("setores").update({ nome: "Outro" }).eq("slug", "rh");
    const apagar = await admin.from("setores").delete().eq("slug", "rh");

    expect(inserir.error).not.toBeNull();
    expect(atualizar.error).not.toBeNull();
    expect(apagar.error).not.toBeNull();
    const { data } = await servico.from("setores").select("nome").eq("slug", "rh").single();
    expect(data?.nome).toBe("RH");
  });

  it("deixa o usuário autenticado ler a lista, e o anônimo não", async () => {
    const admin = await como("admin@rigonicontabil.local", "admin123");
    const anonimo = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    const logado = await admin.from("setores").select("slug");
    const deslogado = await anonimo.from("setores").select("slug");

    expect(logado.data?.length).toBeGreaterThanOrEqual(9);
    expect(deslogado.error).not.toBeNull();
  });

  it("tira o enum e liga as 12 colunas de Setor à tabela por chave estrangeira", async () => {
    const enums = await consultar<{ typname: string }>(
      "select typname from pg_type where typname = 'setor_slug'",
    );
    const ligadas = await consultar<{ coluna: string }>(`
      select c.conrelid::regclass::text || '.' || a.attname as coluna
        from pg_constraint c
        join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
       where c.contype = 'f' and c.confrelid = 'public.setores'::regclass
         and format_type(a.atttypid, a.atttypmod) = 'text'`);

    expect(enums).toEqual([]);
    expect(ligadas.map((l) => l.coluna)).toEqual(
      expect.arrayContaining([
        "alertas_setor.setor",
        "atendimentos.setor",
        "cliente_contatos.dono_setor",
        "cliente_observacoes_setor.setor",
        "cliente_parcelamentos.setor",
        "cliente_responsaveis.setor",
        "destinos_de_envio.setor",
        "perfis.setor",
        "registros_auditoria.setor",
        "tipos_de_envio_do_setor.setor",
        "transferencias.setor_origem",
        "transferencias.setor_destino",
      ]),
    );
  });

  it("deixa sem EXECUTE para anon as funções que usam a recepção, já recriadas", async () => {
    const abertas = await consultar<{ proname: string }>(`
      select p.proname
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.prosrc ~ 'setor_e_recepcao'
         and has_function_privilege('anon', p.oid, 'execute')`);

    expect(abertas).toEqual([]);
  });

  it("não deixa o enum setor_slug no banco: a função de espera comum recebe text", async () => {
    const { data, error } = await servico.rpc("destinatario_da_espera", {
      p_cliente_id: "00000000-0000-0000-0000-000000000000",
      p_setor: "recepcao",
    });

    expect(error).toBeNull();
    expect(data).toBeNull();
  });
});
