import { SupabaseOrigemDoClienteRepository } from "@/modules/clientes/infra/repositories/origem-do-cliente.repository";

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

const CNPJ_TRANSFERIDO = "11222333001153";
const CNPJ_ANTIGO = "11222333001234";

const ator = (nome: string): CasoDaFicha => {
  const caso = CASOS_DA_FICHA.find((item) => item.nome === nome);
  if (!caso) throw new Error(`Caso desconhecido: ${nome}`);
  return caso;
};

const origemPor = async (nome: string, clienteId: string) =>
  new SupabaseOrigemDoClienteRepository(await entrarComoAtor(ator(nome))).obter(clienteId);

let transferido: string;
let antigo: string;

beforeAll(async () => {
  await removerClientesDeTeste([CNPJ_TRANSFERIDO, CNPJ_ANTIGO]);
  await prepararAtores(CASOS_DA_FICHA);
  transferido = await criarClienteDeTeste(CNPJ_TRANSFERIDO, "simples_nacional");
  antigo = await criarClienteDeTeste(CNPJ_ANTIGO, "simples_nacional");
  const { error } = await adminDoBanco()
    .from("clientes")
    .update({
      origem: "transferencia",
      escritorio_antigo: "Contábil Antiga",
      data_inicio_responsabilidade: "2027-01-10",
    })
    .eq("id", transferido);
  if (error) throw new Error(error.message);
});

afterAll(async () => {
  await removerClientesDeTeste([CNPJ_TRANSFERIDO, CNPJ_ANTIGO]);
  await removerAtores(CASOS_DA_FICHA);
});

describe("origem do Cliente", () => {
  it("o Admin lê a origem, o escritório antigo e a data de início", async () => {
    const origem = await origemPor("Admin", transferido);

    expect(origem.ok && origem.value).toEqual({
      origem: "transferencia",
      escritorioAntigo: "Contábil Antiga",
      dataInicioResponsabilidade: "2027-01-10",
      dataFimResponsabilidade: null,
    });
  });

  it.each(["Funcionário do ADM", "Líder do ADM", "Funcionário do Societário"])(
    "%s lê a mesma origem que o Admin",
    async (nome) => {
      const origem = await origemPor(nome, transferido);

      expect(origem.ok && origem.value?.escritorioAntigo).toBe("Contábil Antiga");
    },
  );

  it("Cliente de antes das Fichas, sem origem gravada, devolve nulo", async () => {
    const origem = await origemPor("Admin", antigo);

    expect(origem.ok && origem.value).toBeNull();
  });

  it("quem não lê o Cliente não recebe a origem", async () => {
    const origem = await origemPor("Funcionário do SN não Responsável", transferido);

    expect(origem.ok && origem.value).toBeNull();
  });
});
