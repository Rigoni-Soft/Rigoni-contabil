import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { SupabaseCnpjEmUsoRepository } from "@/modules/fichas/infra/repositories/cnpj-em-uso.repository";
import { SupabaseFichaRepository } from "@/modules/fichas/infra/repositories/ficha.repository";
import { ForbiddenError } from "@/shared/errors/forbidden.error";

import {
  adminDoBanco,
  entrarComoAtor,
  prepararAtores,
  removerAtores,
} from "../../../../../test-support/atores-de-acesso";
import {
  CASOS_DA_FICHA,
  type CasoDaFicha,
} from "../../../../../test-support/casos-de-acesso-da-ficha";
import {
  criarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";

const CNPJ_ATIVO = "11222333000777";
const CNPJ_INATIVO = "11222333000858";
const CNPJ_DA_FICHA = "11222333000939";
const CNPJ_LIVRE = "11222333001072";

const ator = (nome: string): CasoDaFicha => {
  const caso = CASOS_DA_FICHA.find((item) => item.nome === nome);
  if (!caso) throw new Error(`Caso desconhecido: ${nome}`);
  return caso;
};

const repositorioDe = async (nome: string) =>
  new SupabaseCnpjEmUsoRepository(await entrarComoAtor(ator(nome)));

const idsCriados: string[] = [];
let clienteAtivo: string;
let clienteInativo: string;
let fichaEmAndamento: string;

beforeAll(async () => {
  await removerClientesDeTeste([CNPJ_ATIVO, CNPJ_INATIVO]);
  await prepararAtores(CASOS_DA_FICHA);
  clienteAtivo = await criarClienteDeTeste(CNPJ_ATIVO, "simples_nacional");
  clienteInativo = await criarClienteDeTeste(CNPJ_INATIVO, "simples_nacional");
  const { error } = await adminDoBanco()
    .from("clientes")
    .update({ data_fim_responsabilidade: "2020-01-31" })
    .eq("id", clienteInativo);
  if (error) throw new Error(error.message);

  fichaEmAndamento = crypto.randomUUID();
  idsCriados.push(fichaEmAndamento);
  const ficha = Ficha.builder()
    .comId(fichaEmAndamento)
    .comTipo("transferencia")
    .comCriadaPor("qualquer")
    .build();
  if (!ficha.ok) throw new Error(ficha.error.message);
  const fichas = new SupabaseFichaRepository(await entrarComoAtor(ator("Funcionário do ADM")));
  for (const resultado of [
    await fichas.criar(ficha.value),
    await fichas.salvarPasso(fichaEmAndamento, "empresa", { cnpj: CNPJ_DA_FICHA }),
  ]) {
    if (!resultado.ok) throw new Error(resultado.error.message);
  }
});

afterAll(async () => {
  const admin = adminDoBanco();
  await removerClientesDeTeste([CNPJ_ATIVO, CNPJ_INATIVO]);
  await admin.from("fichas").delete().in("id", idsCriados);
  await admin.from("registros_auditoria").delete().in("alvo", idsCriados);
  await removerAtores(CASOS_DA_FICHA);
});

describe("onde o CNPJ já está", () => {
  it("acha o Cliente ativo", async () => {
    const onde = await (await repositorioDe("Funcionário do ADM")).onde(CNPJ_ATIVO);

    expect(onde.ok && onde.value).toEqual({ tipo: "cliente", id: clienteAtivo, ativo: true });
  });

  it("acha o Cliente inativo e diz que está inativo", async () => {
    const onde = await (await repositorioDe("Funcionário do ADM")).onde(CNPJ_INATIVO);

    expect(onde.ok && onde.value).toEqual({ tipo: "cliente", id: clienteInativo, ativo: false });
  });

  it("acha a Ficha em andamento e não conta a própria Ficha", async () => {
    const repositorio = await repositorioDe("Admin");

    const achada = await repositorio.onde(CNPJ_DA_FICHA);
    const propria = await repositorio.onde(CNPJ_DA_FICHA, fichaEmAndamento);

    expect(achada.ok && achada.value).toEqual({ tipo: "ficha", id: fichaEmAndamento });
    expect(propria.ok && propria.value).toBeNull();
  });

  it("aceita o CNPJ com máscara", async () => {
    const onde = await (await repositorioDe("Admin")).onde("11.222.333/0007-77");

    expect(onde.ok && onde.value).toMatchObject({ tipo: "cliente", id: clienteAtivo });
  });

  it("CNPJ livre não está em lugar nenhum", async () => {
    const onde = await (await repositorioDe("Admin")).onde(CNPJ_LIVRE);

    expect(onde.ok && onde.value).toBeNull();
  });

  it.each(["Funcionário da Recepção Responsável", "Líder do SN", "Líder do RH"])(
    "recusa %s: quem não cria nem preenche Ficha não consulta",
    async (nome) => {
      const onde = await (await repositorioDe(nome)).onde(CNPJ_ATIVO);

      expect(!onde.ok && onde.error).toBeInstanceOf(ForbiddenError);
    },
  );
});
