import { SupabaseLeitorDoClienteGateway } from "@/modules/fichas/infra/gateways/supabase-leitor-do-cliente.gateway";
import { ForbiddenError } from "@/shared/errors/forbidden.error";

import { prepararAtores, removerAtores } from "../../../../../test-support/atores-de-acesso";
import { CASOS_DA_FICHA } from "../../../../../test-support/casos-de-acesso-da-ficha";
import {
  criarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";
import { clienteDoCaso } from "../../../../../test-support/documentos-da-ficha-de-integracao";

const CNPJ = "11222333001477";
let clienteId: string;

beforeAll(async () => {
  await removerClientesDeTeste([CNPJ]);
  await prepararAtores(CASOS_DA_FICHA);
  clienteId = await criarClienteDeTeste(CNPJ, "simples_nacional");
});

afterAll(async () => {
  await removerClientesDeTeste([CNPJ]);
  await removerAtores(CASOS_DA_FICHA);
});

describe("SupabaseLeitorDoClienteGateway", () => {
  it("o Admin lê os dados do Cliente na forma dos passos da Ficha", async () => {
    const leitor = new SupabaseLeitorDoClienteGateway(await clienteDoCaso("Admin"));

    const lido = await leitor.ler(clienteId);

    expect(lido.ok && lido.value?.cnpj).toBe(CNPJ);
    expect(lido.ok && lido.value?.regime).toBe("simples_nacional");
  });

  it("quem não lê o Cliente recebe recusa", async () => {
    const leitor = new SupabaseLeitorDoClienteGateway(
      await clienteDoCaso("Funcionário do Tributário não Responsável"),
    );

    const lido = await leitor.ler(clienteId);

    expect(!lido.ok && lido.error).toBeInstanceOf(ForbiddenError);
  });
});
