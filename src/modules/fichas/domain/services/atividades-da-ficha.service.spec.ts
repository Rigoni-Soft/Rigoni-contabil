import {
  atividadesDoPasso,
  atribuirAtividade,
  removerAtividade,
} from "@/modules/fichas/domain/services/atividades-da-ficha.service";

import { ADVOCACIA, ODONTOLOGIA } from "../../../../../test-support/fichas-falsas";

const SOFTWARE = {
  cnae: "6201501",
  descricao: "Desenvolvimento de programas de computador sob encomenda",
  regimePossivel: "simples_nacional",
  anexos: ["III", "V"],
  elegivelFatorR: true,
};

describe("atividades da Ficha", () => {
  it("copia da tabela o regime, os anexos e o Fator R na hora da escolha", () => {
    const [atividade] = atribuirAtividade([], ODONTOLOGIA, true);

    expect(atividade).toEqual({ ...ODONTOLOGIA, principal: true });
    expect(atividade.anexos).not.toBe(ODONTOLOGIA.anexos);
  });

  it("guarda uma só principal: a nova principal rebaixa a anterior a secundária", () => {
    const primeira = atribuirAtividade([], ODONTOLOGIA, true);
    const segunda = atribuirAtividade(primeira, ADVOCACIA, true);

    expect(segunda.map(({ cnae, principal }) => ({ cnae, principal }))).toEqual([
      { cnae: ADVOCACIA.cnae, principal: true },
      { cnae: ODONTOLOGIA.cnae, principal: false },
    ]);
  });

  it("aceita várias secundárias sem mexer na principal", () => {
    const atuais = atribuirAtividade(atribuirAtividade([], ODONTOLOGIA, true), ADVOCACIA, false);
    const todas = atribuirAtividade(atuais, SOFTWARE, false);

    expect(todas.filter(({ principal }) => principal).map(({ cnae }) => cnae)).toEqual([
      ODONTOLOGIA.cnae,
    ]);
    expect(todas).toHaveLength(3);
  });

  it("escolher de novo a mesma atividade a troca de papel, sem duplicar", () => {
    const atuais = atribuirAtividade([], ODONTOLOGIA, true);
    const rebaixada = atribuirAtividade(atuais, ODONTOLOGIA, false);

    expect(rebaixada).toEqual([{ ...ODONTOLOGIA, principal: false }]);
  });

  it("remove pelo código", () => {
    const atuais = atribuirAtividade(atribuirAtividade([], ODONTOLOGIA, true), ADVOCACIA, false);

    expect(removerAtividade(atuais, ODONTOLOGIA.cnae).map(({ cnae }) => cnae)).toEqual([
      ADVOCACIA.cnae,
    ]);
  });

  it("lê do passo só o que tem o formato de atividade", () => {
    const valida = { ...ODONTOLOGIA, principal: true };

    expect(atividadesDoPasso({ atividades: [valida, { cnae: 1 }, "lixo", null] })).toEqual([
      valida,
    ]);
    expect(atividadesDoPasso({ atividades: "x" })).toEqual([]);
    expect(atividadesDoPasso(undefined)).toEqual([]);
  });
});
