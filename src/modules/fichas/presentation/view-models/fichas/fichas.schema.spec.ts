import {
  consultarCepSchema,
  enviarFichaSchema,
  listarFichasSchema,
  salvarPassoSchema,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.schema";

const FICHA = "6a1c1d3e-0000-4000-8000-000000000001";

describe("schemas das Server Actions da Ficha", () => {
  it("aceita o rascunho vazio de cada passo, porque o rascunho não exige nada", () => {
    for (const passo of ["empresa", "endereco", "contatos", "socios", "valores"]) {
      expect(salvarPassoSchema.safeParse({ fichaId: FICHA, passo, dados: {} }).success).toBe(true);
    }
  });

  it("aceita a empresa completa", () => {
    const resultado = salvarPassoSchema.safeParse({
      fichaId: FICHA,
      passo: "empresa",
      dados: {
        razaoSocial: ["A Ltda", "B Ltda", "C Ltda"],
        data: "2026-12-15",
        regime: "simples_nacional",
        telefone: "11999990000",
      },
    });

    expect(resultado.success).toBe(true);
  });

  it.each([
    ["mais de três opções de razão social", { razaoSocial: ["a", "b", "c", "d"] }],
    ["data inválida", { data: "15/12/2026" }],
    ["Regime desconhecido", { regime: "outro" }],
  ])("recusa %s", (_nome, dados) => {
    expect(salvarPassoSchema.safeParse({ fichaId: FICHA, passo: "empresa", dados }).success).toBe(
      false,
    );
  });

  it("recusa valor negativo, passo desconhecido e Ficha sem id válido", () => {
    expect(
      salvarPassoSchema.safeParse({ fichaId: FICHA, passo: "valores", dados: { irpjAnual: -1 } })
        .success,
    ).toBe(false);
    expect(salvarPassoSchema.safeParse({ fichaId: FICHA, passo: "x", dados: {} }).success).toBe(
      false,
    );
    expect(enviarFichaSchema.safeParse({ fichaId: "1" }).success).toBe(false);
  });

  it("recusa dado livre grande demais", () => {
    const grande = { texto: "x".repeat(25_000) };

    expect(
      salvarPassoSchema.safeParse({ fichaId: FICHA, passo: "documentos", dados: grande }).success,
    ).toBe(false);
  });

  it("o filtro da lista só aceita tipo e estado conhecidos", () => {
    expect(listarFichasSchema.safeParse({ tipo: "abertura", estado: "rascunho" }).success).toBe(
      true,
    );
    expect(listarFichasSchema.safeParse({ tipo: "x" }).success).toBe(false);
  });

  it("o CEP aceita com e sem hífen", () => {
    expect(consultarCepSchema.safeParse({ cep: "01310-100" }).success).toBe(true);
    expect(consultarCepSchema.safeParse({ cep: "01310100" }).success).toBe(true);
    expect(consultarCepSchema.safeParse({ cep: "123" }).success).toBe(false);
  });
});
