import { dadosIniciais } from "@/modules/fichas/presentation/view-models/ficha/ficha.presenter";

import {
  atividadesSalvas,
  dadosDoPassoDoProspect,
  documentosDoProspect,
  pendenciasDoProspect,
} from "./prospect.presenter";

describe("prospect.presenter", () => {
  it("os dados da empresa saem sem o Regime, que o prospect não preenche", () => {
    const dados = dadosIniciais({ empresa: { razaoSocial: ["A"], regime: "simples_nacional" } });

    expect(dadosDoPassoDoProspect("empresa", dados)).not.toHaveProperty("regime");
    expect(dadosDoPassoDoProspect("empresa", dados).razaoSocial).toEqual(["A"]);
  });

  it("aponta o que falta para enviar", () => {
    const pendencias = pendenciasDoProspect({ nome: "", contato: "" }, dadosIniciais({}));

    expect(pendencias.map(({ passoId }) => passoId)).toEqual(["identificacao", "empresa"]);
  });

  it("lê as atividades salvas sem enquadramento", () => {
    const [atividade] = atividadesSalvas({
      atividade: { atividades: [{ cnae: "4721102", descricao: "Padaria", principal: true }] },
    });

    expect(atividade).toMatchObject({ descricao: "Padaria", regime: "", principal: true });
  });

  it("dá chave própria a cada documento, sem data de envio", () => {
    const [documento] = documentosDoProspect([
      {
        categoria: "outros",
        socioRef: null,
        rotulo: "Procuração",
        versao: 2,
        nomeDoArquivo: "p.pdf",
        tamanhoEmBytes: 10,
      },
    ]);

    expect(documento).toMatchObject({ id: "outros--Procuração-2", enviadoEm: "" });
  });
});
