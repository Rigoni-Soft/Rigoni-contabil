import { createClient } from "@supabase/supabase-js";

import { SupabaseAtendimentoRepository } from "@/modules/atendimento/infra/repositories/atendimento.repository";

import { criarAdminLocal, URL_LOCAL } from "../../../../../test-support/admin-supabase-local";
import { abrirComDono } from "../../../../../test-support/atendimento-com-dono";
import {
  criarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";

const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";
const ADMIN_ID = "11111111-1111-1111-1111-111111111111";
const CNPJS = ["11444777009467", "11444777009548"];
const TELEFONE = "61955540201";

const admin = criarAdminLocal(SERVICE_KEY);
const repositorio = new SupabaseAtendimentoRepository(admin);
const usuarios: string[] = [];

async function criarFuncionario(setor: string): Promise<string> {
  const email = `liberar-402-${crypto.randomUUID()}@teste.local`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: "senha-de-teste-123",
    email_confirm: true,
  });
  if (error || !data.user) throw new Error(`Falha ao criar ${email}: ${error?.message}`);
  usuarios.push(data.user.id);
  const perfil = await admin
    .from("perfis")
    .insert({ id: data.user.id, nome: "Pessoa 402", email, papel: "funcionario", setor });
  if (perfil.error) throw new Error(perfil.error.message);
  return data.user.id;
}

async function mudarDeSetor(id: string, setor: string): Promise<void> {
  const { error } = await admin.from("perfis").update({ setor }).eq("id", id);
  if (error) throw new Error(error.message);
}

async function responsavelEm(clienteId: string, setor: string, id: string): Promise<void> {
  const { error } = await admin
    .from("cliente_responsaveis")
    .insert({ cliente_id: clienteId, setor, responsavel_id: id });
  if (error) throw new Error(error.message);
}

// Uma pessoa Responsável por um Cliente no Simples Nacional e por outro em outro Setor, com um
// Atendimento em andamento: o trabalho inteiro que sair do Setor tem de soltar.
async function pessoaComTrabalho() {
  const pessoa = await criarFuncionario("rh");
  const [clienteRh, clienteSn] = await Promise.all(
    CNPJS.map((cnpj) => criarClienteDeTeste(cnpj, "simples_nacional")),
  );
  await responsavelEm(clienteRh, "rh", pessoa);
  await mudarDeSetor(pessoa, "simples_nacional");
  await responsavelEm(clienteSn, "simples_nacional", pessoa);
  const atendimento = await abrirComDono(
    admin,
    repositorio,
    {
      telefone: TELEFONE,
      chave: TELEFONE,
      clienteId: null,
      setor: "simples_nacional",
      mensagens: [{ autor: "contato", texto: "mensagem" }],
    },
    pessoa,
  );
  return { pessoa, clientes: [clienteRh, clienteSn], atendimento };
}

const contar = (pessoa: string) =>
  admin.rpc("contar_trabalho_da_pessoa", { alvo_id: pessoa }).single();

const liberar = (pessoa: string) =>
  admin.rpc("liberar_pessoa_do_setor", { alvo_id: pessoa, ator_id: ADMIN_ID }).single();

async function responsaveisDe(clientes: string[]) {
  const { data } = await admin
    .from("cliente_responsaveis")
    .select("cliente_id")
    .in("cliente_id", clientes);
  return data ?? [];
}

async function dono(atendimentoId: string) {
  const { data } = await admin
    .from("atendimentos")
    .select("funcionario_id, status, setor")
    .eq("id", atendimentoId)
    .single();
  return data;
}

async function auditoriasDe(pessoa: string, alvos: string[]) {
  const { data } = await admin
    .from("registros_auditoria")
    .select("ator, acao, alvo, resultado")
    .eq("ator", ADMIN_ID)
    .in("alvo", alvos);
  return (data ?? []).map((r) => `${r.acao} ${r.alvo}`).sort();
}

async function limpar() {
  await admin.from("atendimentos").delete().eq("chave_telefone", TELEFONE);
  await removerClientesDeTeste(CNPJS);
  for (const id of usuarios.splice(0)) await admin.auth.admin.deleteUser(id);
}

beforeEach(limpar);
afterAll(limpar);

describe("liberar a pessoa do Setor", () => {
  it("a pré-checagem devolve as contagens sem alterar nada", async () => {
    const { pessoa, clientes, atendimento } = await pessoaComTrabalho();

    const { data, error } = await contar(pessoa);

    expect(error).toBeNull();
    expect(data).toEqual({ clientes_soltos: 2, atendimentos_devolvidos: 1 });
    expect(await responsaveisDe(clientes)).toHaveLength(2);
    expect((await dono(atendimento))?.funcionario_id).toBe(pessoa);
  });

  it("solta o Responsável em todos os Setores, devolve o Atendimento e audita cada efeito", async () => {
    const { pessoa, clientes, atendimento } = await pessoaComTrabalho();

    const { data, error } = await liberar(pessoa);

    expect(error).toBeNull();
    expect(data).toEqual({ clientes_soltos: 2, atendimentos_devolvidos: 1 });
    expect(await responsaveisDe(clientes)).toEqual([]);
    expect(await dono(atendimento)).toEqual({
      funcionario_id: null,
      status: "em_andamento",
      setor: "simples_nacional",
    });
    expect(await auditoriasDe(pessoa, [...CNPJS, atendimento])).toEqual(
      [
        `atendimento.devolver-fila ${atendimento}`,
        `cliente.remover-responsavel ${CNPJS[0]}`,
        `cliente.remover-responsavel ${CNPJS[1]}`,
      ].sort(),
    );
  });

  it("sem trabalho nenhum, devolve zeros", async () => {
    const pessoa = await criarFuncionario("rh");

    expect((await liberar(pessoa)).data).toEqual({
      clientes_soltos: 0,
      atendimentos_devolvidos: 0,
    });
  });

  it.each(["liberar_pessoa_do_setor", "contar_trabalho_da_pessoa"])(
    "%s não é chamada por quem não é o servidor",
    async (funcao) => {
      const argumentos =
        funcao === "liberar_pessoa_do_setor"
          ? { alvo_id: ADMIN_ID, ator_id: ADMIN_ID }
          : { alvo_id: ADMIN_ID };
      const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? URL_LOCAL;
      const anonimo = createClient(url, chave, { auth: { persistSession: false } });
      const autenticado = createClient(url, chave, { auth: { persistSession: false } });
      await autenticado.auth.signInWithPassword({
        email: "lider.sn@rigonicontabil.local",
        password: "lider123",
      });

      expect((await anonimo.rpc(funcao, argumentos)).error?.code).toBe("42501");
      expect((await autenticado.rpc(funcao, argumentos)).error?.code).toBe("42501");
    },
  );
});
