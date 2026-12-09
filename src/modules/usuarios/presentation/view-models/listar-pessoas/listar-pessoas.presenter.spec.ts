import { pessoasVisiveisNaLista, setoresParaOFiltro } from "./listar-pessoas.presenter";

describe("listar-pessoas.presenter", () => {
  it("ordena os Setores do filtro pelo nome, sem depender da ordem de chegada", () => {
    expect(setoresParaOFiltro({ rh: "RH", sn: "Simples Nacional", adm: "Administrativo" })).toEqual(
      [
        ["adm", "Administrativo"],
        ["rh", "RH"],
        ["sn", "Simples Nacional"],
      ],
    );
  });

  it("esconde quem já foi desativado, mas mantém quem ainda tem desativação pendente", () => {
    const ativa = { id: "a", desativado: false, desativacaoPendente: false };
    const pendente = { id: "b", desativado: true, desativacaoPendente: true };
    const concluida = { id: "c", desativado: true, desativacaoPendente: false };

    expect(pessoasVisiveisNaLista([ativa, pendente, concluida])).toEqual([ativa, pendente]);
  });
});
