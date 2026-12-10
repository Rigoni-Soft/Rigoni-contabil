import type { ConsultaDeCnpjDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { ConsultorDeCnpjPort } from "@/modules/fichas/application/ports/out/consultor-de-cnpj.provider";
import type { SessaoPort } from "@/modules/fichas/application/ports/out/sessao.provider";
import { ok } from "@/shared/kernel/result";

import { ConsultarCnpj } from "./consultar-cnpj.use-case";

const CONSULTA = { cnpj: "11222333000181", razaoSocial: "Padaria" } as ConsultaDeCnpjDto;

function montar(papel: string | null) {
  const recebidos: string[] = [];
  const consultor: ConsultorDeCnpjPort = {
    consultar: async (cnpj) => {
      recebidos.push(cnpj);
      return ok(CONSULTA);
    },
  };
  const sessao: SessaoPort = {
    usuarioAtual: async () => (papel ? { id: "u1", papel, setor: "societario" } : null),
  } as SessaoPort;
  return { recebidos, caso: new ConsultarCnpj(sessao, consultor) };
}

describe("ConsultarCnpj", () => {
  it("recusa sem sessão, sem consultar", async () => {
    const { caso, recebidos } = montar(null);

    const resultado = await caso.execute("11.222.333/0001-81");

    expect(!resultado.ok && resultado.error.code).toBe("FORBIDDEN");
    expect(recebidos).toEqual([]);
  });

  it("recusa CNPJ inválido sem consultar", async () => {
    const { caso, recebidos } = montar("funcionario");

    const resultado = await caso.execute("11.222.333/0001-82");

    expect(!resultado.ok && resultado.error.code).toBe("VALIDATION_ERROR");
    expect(recebidos).toEqual([]);
  });

  it("consulta só os dígitos de quem preenche Ficha", async () => {
    const { caso, recebidos } = montar("funcionario");

    const resultado = await caso.execute("11.222.333/0001-81");

    expect(resultado.ok && resultado.value).toEqual(CONSULTA);
    expect(recebidos).toEqual(["11222333000181"]);
  });
});
