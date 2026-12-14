import type { EnderecoPorCepDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { ConsultorDeCepPort } from "@/modules/fichas/application/ports/out/consultor-de-cep.provider";
import { ConsultarCep } from "@/modules/fichas/application/use-cases/consultar-cep.use-case";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ServicoExternoError } from "@/shared/errors/servico-externo.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok } from "@/shared/kernel/result";

import {
  FUNCIONARIO_RECEPCAO,
  LIDER_ADM,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";

const ENDERECO: EnderecoPorCepDto = {
  cep: "01310100",
  logradouro: "Avenida Paulista",
  bairro: "Bela Vista",
  cidade: "São Paulo",
  uf: "SP",
};

function consultorEspiao(falha = false) {
  const consultados: string[] = [];
  const consultor: ConsultorDeCepPort = {
    consultar: async (cep) => {
      consultados.push(cep);
      return falha ? err(new ServicoExternoError("fora do ar")) : ok(ENDERECO);
    },
  };
  return { consultados, consultor };
}

describe("ConsultarCep", () => {
  it("normaliza o CEP e devolve o endereço", async () => {
    const { consultados, consultor } = consultorEspiao();

    const resultado = await new ConsultarCep(sessaoDe(LIDER_ADM), consultor).execute("01310-100");

    expect(resultado.ok && resultado.value).toEqual(ENDERECO);
    expect(consultados).toEqual(["01310100"]);
  });

  it("recusa CEP que não tem 8 dígitos sem consultar a fonte", async () => {
    const { consultados, consultor } = consultorEspiao();

    const resultado = await new ConsultarCep(sessaoDe(LIDER_ADM), consultor).execute("123");

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ValidationError);
    expect(consultados).toHaveLength(0);
  });

  it("a falha da fonte volta como erro tratado, para preencher à mão", async () => {
    const { consultor } = consultorEspiao(true);

    const resultado = await new ConsultarCep(sessaoDe(LIDER_ADM), consultor).execute("01310100");

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ServicoExternoError);
  });

  it("recusa quem não preenche formulário", async () => {
    const { consultados, consultor } = consultorEspiao();

    const resultado = await new ConsultarCep(sessaoDe(FUNCIONARIO_RECEPCAO), consultor).execute(
      "01310100",
    );

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ForbiddenError);
    expect(consultados).toHaveLength(0);
  });
});
