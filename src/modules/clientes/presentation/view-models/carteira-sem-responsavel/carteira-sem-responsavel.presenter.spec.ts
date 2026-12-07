import {
  BUCKET_SEM_RESPONSAVEL,
  cartaoSemResponsavel,
  linhasSemResponsavel,
} from "./carteira-sem-responsavel.presenter";

describe("carteira sem Responsável (presenter)", () => {
  it("o card leva a contagem, em tom de atenção só quando maior que zero", () => {
    expect(BUCKET_SEM_RESPONSAVEL).toBe("sem-responsavel");
    expect(cartaoSemResponsavel(3, 10).cards[0]).toMatchObject({
      id: "sem-responsavel",
      titulo: "Sem responsável",
      cor: "atencao",
      quantidade: 3,
      total: 10,
    });
    expect(cartaoSemResponsavel(0, 10).cards[0].cor).toBe("informativo");
  });

  it("formata a data no fuso do escritório e usa travessão para quem nunca teve", () => {
    const base = { clienteId: "c", empresa: "Alfa", cnpj: "1" };

    const [com, sem] = linhasSemResponsavel([
      { ...base, semResponsavelDesde: "2026-11-02T01:00:00Z", retiradoPor: "Bia" },
      { ...base, semResponsavelDesde: null, retiradoPor: null },
    ]);

    expect(com.retirada).toEqual({ desde: "01/11/2026", por: "Bia" });
    expect(sem.retirada).toEqual({ desde: "—", por: "—" });
  });
});
