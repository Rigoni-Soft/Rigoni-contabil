import type { FichaDto } from "@/modules/fichas/application/dtos/ficha.dto";

import {
  atividadeDoResultado,
  atividadeSalva,
  atividadesDoPassoSalvo,
  type AtividadeSalva,
} from "./atividades.presenter";

const SALVA: AtividadeSalva = {
  cnae: "7020400",
  descricao: "Consultoria em gestão empresarial",
  regimePossivel: "simples_nacional",
  anexos: ["III", "V"],
  elegivelFatorR: true,
  principal: true,
};

describe("atividadeDoResultado", () => {
  it("traduz o item da busca: regime por extenso, anexos em lista e Fator R", () => {
    expect(
      atividadeDoResultado({
        id: "7020400",
        titulo: "Consultoria em gestão empresarial",
        subtitulo: "7020-4/00",
        dados: { regime: "simples_nacional", anexos: "III,V", fatorR: "true" },
      }),
    ).toEqual({
      cnae: "7020400",
      cnaeFormatado: "7020-4/00",
      descricao: "Consultoria em gestão empresarial",
      regime: "Simples Nacional",
      anexos: ["III", "V"],
      fatorR: true,
    });
  });

  it("sem dados, sem anexos e sem Fator R; formata o CNAE quando falta o subtítulo", () => {
    expect(atividadeDoResultado({ id: "4721102", titulo: "Padaria" })).toEqual({
      cnae: "4721102",
      cnaeFormatado: "4721-1/02",
      descricao: "Padaria",
      regime: "",
      anexos: [],
      fatorR: false,
    });
  });

  it("regime desconhecido aparece como veio, sem inventar rótulo", () => {
    expect(
      atividadeDoResultado({ id: "1", titulo: "X", dados: { regime: "outro_regime" } }).regime,
    ).toBe("outro_regime");
  });
});

describe("atividadeSalva", () => {
  it("traduz a atividade gravada na Ficha, com a marca de principal", () => {
    expect(atividadeSalva(SALVA)).toEqual({
      cnae: "7020400",
      cnaeFormatado: "7020-4/00",
      descricao: "Consultoria em gestão empresarial",
      regime: "Simples Nacional",
      anexos: ["III", "V"],
      fatorR: true,
      principal: true,
    });
  });

  it("Fora do Simples ganha o rótulo próprio", () => {
    expect(atividadeSalva({ ...SALVA, regimePossivel: "fora_do_simples" }).regime).toBe(
      "Fora do Simples",
    );
  });
});

describe("atividadesDoPassoSalvo", () => {
  const passos = (atividades: unknown) =>
    ({ atividade: { atividades } }) as unknown as FichaDto["passos"];

  it("lê as atividades do passo gravado", () => {
    expect(atividadesDoPassoSalvo(passos([SALVA]))).toEqual([atividadeSalva(SALVA)]);
  });

  it("passo ausente ou com formato inesperado vira lista vazia", () => {
    expect(atividadesDoPassoSalvo({} as FichaDto["passos"])).toEqual([]);
    expect(atividadesDoPassoSalvo(passos("texto"))).toEqual([]);
  });

  it("descarta item que não é objeto", () => {
    expect(atividadesDoPassoSalvo(passos([null, 3, "x", SALVA]))).toEqual([atividadeSalva(SALVA)]);
  });
});
