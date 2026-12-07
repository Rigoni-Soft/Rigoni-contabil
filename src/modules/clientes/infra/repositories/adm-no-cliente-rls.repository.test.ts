import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import {
  adminDoBanco,
  entrarComoAtor,
  prepararAtores,
  removerAtores,
} from "../../../../../test-support/atores-de-acesso";
import { CASOS_DE_ACESSO } from "../../../../../test-support/casos-de-acesso-ao-cliente";
import {
  criarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";

const CNPJS = ["42700001000150"];
const SEM_PERMISSAO = "42501";

const casoDe = (nome: string) => CASOS_DE_ACESSO.find((caso) => caso.nome === nome)!;

let clienteId: string;
let contatoDoSn: string;
let liderDoAdm: SupabaseClient;
let funcionarioDoAdm: SupabaseClient;
let funcionarioDoSnSemCliente: SupabaseClient;

beforeAll(async () => {
  await removerClientesDeTeste(CNPJS);
  await prepararAtores();
  clienteId = await criarClienteDeTeste(CNPJS[0], "simples_nacional");
  contatoDoSn = crypto.randomUUID();
  const contato = await adminDoBanco().from("cliente_contatos").insert({
    id: contatoDoSn,
    cliente_id: clienteId,
    nome: "Contato do SN",
    telefone: "11987654321",
    dono_setor: "simples_nacional",
  });
  if (contato.error) throw new Error(`Falha ao criar o contato: ${contato.error.message}`);
  liderDoAdm = await entrarComoAtor(casoDe("Líder do ADM"));
  funcionarioDoAdm = await entrarComoAtor(casoDe("Funcionário do ADM"));
  funcionarioDoSnSemCliente = await entrarComoAtor(casoDe("Funcionário do SN não Responsável"));
});

afterAll(async () => {
  await removerClientesDeTeste(CNPJS);
  await removerAtores();
});

const idDe = async (supabase: SupabaseClient) => (await supabase.auth.getUser()).data.user!.id;

describe("o ADM no Cliente", () => {
  it("lê o Cliente de que ninguém do ADM é Responsável, sem o caminho do contrato social", async () => {
    const basico = await funcionarioDoAdm.from("clientes_basico").select("*").eq("id", clienteId);
    const tabela = await funcionarioDoAdm
      .from("clientes")
      .select("contrato_social_caminho")
      .eq("id", clienteId);

    expect(basico.data).toHaveLength(1);
    expect(basico.data![0]).not.toHaveProperty("contrato_social_caminho");
    expect(tabela.data).toEqual([]);
  });

  it("o Funcionário de outro Setor segue sem ler o Cliente, e o anônimo não lê nada", async () => {
    const anonimo = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
      { auth: { persistSession: false } },
    );

    const doSn = await funcionarioDoSnSemCliente
      .from("clientes_basico")
      .select("id")
      .eq("id", clienteId);
    const semSessao = await anonimo.from("clientes_basico").select("id").eq("id", clienteId);

    expect(doSn.data).toEqual([]);
    expect(semSessao.error?.code).toBe(SEM_PERMISSAO);
  });

  it.each([
    ["Líder", () => liderDoAdm],
    ["Funcionário", () => funcionarioDoAdm],
  ])("o %s do ADM não atribui Responsável, nem no próprio Setor", async (_papel, sessao) => {
    const responsavel = await idDe(funcionarioDoAdm);

    for (const setor of ["administrativo", "simples_nacional"]) {
      const { error } = await sessao()
        .from("cliente_responsaveis")
        .insert({ cliente_id: clienteId, setor, responsavel_id: responsavel });

      expect(error).not.toBeNull();
    }
    const gravados = await adminDoBanco()
      .from("cliente_responsaveis")
      .select("setor")
      .eq("cliente_id", clienteId);
    expect(gravados.data).toEqual([]);
  });

  it("o Líder do Societário não atribui Responsável no próprio Setor", async () => {
    const lider = await entrarComoAtor(casoDe("Líder do Societário"));
    const funcionario = await entrarComoAtor(casoDe("Funcionário do Societário"));

    const { error } = await lider.from("cliente_responsaveis").insert({
      cliente_id: clienteId,
      setor: "societario",
      responsavel_id: await idDe(funcionario),
    });

    expect(error?.code).toBe(SEM_PERMISSAO);
  });

  it("não define Destino de envio, pela RPC nem direto na tabela", async () => {
    for (const sessao of [liderDoAdm, funcionarioDoAdm]) {
      const porRpc = await sessao.rpc("definir_tipos_de_envio_do_contato", {
        p_cliente_id: clienteId,
        p_contato_id: contatoDoSn,
        p_tipos: ["todos"],
      });
      const direto = await sessao.from("destinos_de_envio").insert({
        cliente_id: clienteId,
        setor: "simples_nacional",
        contato_id: contatoDoSn,
        canal: "whatsapp",
      });

      expect(porRpc.error?.code).toBe(SEM_PERMISSAO);
      expect(direto.error?.code).toBe(SEM_PERMISSAO);
    }
  });

  it("cadastra Contato do próprio Setor e corrige o de outro, como o Admin", async () => {
    const novo = await funcionarioDoAdm.rpc("salvar_contato_do_cliente", {
      p_cliente_id: clienteId,
      p_contato: { nome: "Contato do ADM", email: "adm@cliente.local" },
    });
    const corrigido = await funcionarioDoAdm.rpc("salvar_contato_do_cliente", {
      p_cliente_id: clienteId,
      p_contato: { id: contatoDoSn, nome: "Contato corrigido", telefone: "11987654321" },
    });

    expect(novo.error).toBeNull();
    expect(corrigido.error).toBeNull();
    const { data } = await adminDoBanco()
      .from("cliente_contatos")
      .select("nome, dono_setor")
      .eq("cliente_id", clienteId)
      .order("nome");
    expect(data).toEqual([
      { nome: "Contato corrigido", dono_setor: "simples_nacional" },
      { nome: "Contato do ADM", dono_setor: "administrativo" },
    ]);
  });

  it("não grava o DAS enviado, que é do sistema", async () => {
    const { error } = await funcionarioDoAdm
      .from("cliente_cadastro_operacional_sn")
      .update({ das_status: "enviado" })
      .eq("cliente_id", clienteId);

    expect(error?.code).toBe("23514");
  });

  it("lê as observações do RH e o Responsável de outro Setor", async () => {
    const admin = adminDoBanco();
    const funcionarioSn = await idDe(funcionarioDoSnSemCliente);
    await admin
      .from("cliente_observacoes_setor")
      .upsert({ cliente_id: clienteId, setor: "rh", observacoes: "nota do RH" });
    await admin
      .from("cliente_responsaveis")
      .insert({ cliente_id: clienteId, setor: "simples_nacional", responsavel_id: funcionarioSn });

    const observacoes = await funcionarioDoAdm
      .from("cliente_observacoes_setor")
      .select("observacoes")
      .eq("cliente_id", clienteId);
    const responsaveis = await funcionarioDoAdm
      .from("cliente_responsaveis")
      .select("responsavel_id")
      .eq("cliente_id", clienteId);

    expect(observacoes.data).toEqual([{ observacoes: "nota do RH" }]);
    expect(responsaveis.data).toEqual([{ responsavel_id: funcionarioSn }]);
    await admin.from("cliente_responsaveis").delete().eq("cliente_id", clienteId);
  });
});
