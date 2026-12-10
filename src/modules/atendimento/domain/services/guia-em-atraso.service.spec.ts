import { mesesDaJanelaDeAtraso } from "./guia-em-atraso.service";

const EM_JANEIRO = new Date("2027-01-15T15:00:00Z");
const EM_DEZEMBRO = new Date("2026-12-07T15:00:00Z");

describe("mesesDaJanelaDeAtraso", () => {
  it.each([
    ["janeiro", EM_JANEIRO, "2026-12", "2026-01"],
    ["dezembro", EM_DEZEMBRO, "2026-11", "2025-12"],
  ])(
    "em %s: 12 meses de vencimento até o mês anterior, do mais recente ao mais antigo",
    (_caso, agora, maisRecente, maisAntigo) => {
      const vencimentos = mesesDaJanelaDeAtraso("das_simples", agora).map((m) => m.vencimento);

      expect(vencimentos).toHaveLength(12);
      expect(vencimentos[0]).toBe(maisRecente);
      expect(vencimentos[11]).toBe(maisAntigo);
      expect(vencimentos).toEqual([...vencimentos].sort().reverse());
    },
  );

  it.each([
    ["das_simples", "2026-11"],
    ["das_mei", "2026-11"],
    ["darf", "2026-11"],
    ["parcelamento", "2026-12"],
  ] as const)("%s que vence em dez/2026 é da competência %s", (tipo, competencia) => {
    expect(mesesDaJanelaDeAtraso(tipo, EM_JANEIRO)[0]).toMatchObject({
      vencimento: "2026-12",
      competencia,
    });
  });

  it("a competência atravessa a virada do ano", () => {
    expect(mesesDaJanelaDeAtraso("das_simples", EM_JANEIRO)[11]).toEqual({
      vencimento: "2026-01",
      competencia: "2025-12",
      rotulo: "vence em jan/2026 (competência dez/2025)",
    });
  });

  it("rotula com o vencimento e a competência", () => {
    expect(mesesDaJanelaDeAtraso("das_simples", EM_DEZEMBRO)[1].rotulo).toBe(
      "vence em out/2026 (competência set/2026)",
    );
  });

  it("início retroativo: não conta atraso de competência anterior ao mês de início", () => {
    const meses = mesesDaJanelaDeAtraso("das_simples", EM_DEZEMBRO, "2026-09-20");

    expect(meses.map((m) => m.competencia)).toEqual(["2026-10", "2026-09"]);
  });

  it("sem data de início (legado), a janela inteira vale", () => {
    expect(mesesDaJanelaDeAtraso("das_simples", EM_DEZEMBRO, null)).toHaveLength(12);
  });

  it("o mês corrente é o de Brasília, não o UTC", () => {
    const viradaEmUtc = new Date("2027-01-01T01:00:00Z");

    expect(mesesDaJanelaDeAtraso("darf", viradaEmUtc)[0].vencimento).toBe("2026-11");
  });
});
