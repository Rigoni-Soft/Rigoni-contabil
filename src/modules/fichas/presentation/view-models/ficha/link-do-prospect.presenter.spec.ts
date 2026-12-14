import { enderecoDoLink, situacaoDoLink } from "./link-do-prospect.presenter";

const LINK = {
  geradoPorNome: "Marta",
  geradoEm: "2026-12-14T12:00:00Z",
  expiraEm: "2026-12-21T12:00:00Z",
  token: "abc" as string | null,
};

describe("link do prospect", () => {
  it("monta o endereço público com o token", () => {
    expect(enderecoDoLink("https://sistema.exemplo", "abc")).toBe(
      "https://sistema.exemplo/ficha/abc",
    );
  });

  it("ativo diz a etiqueta e até quando vale", () => {
    const situacao = situacaoDoLink({ ...LINK, estado: "ativo" });

    expect(situacao?.rotulo).toBe("Ativo");
    expect(situacao?.detalhe).toContain("Expira em 21/12/2026");
  });

  it("ativo sem como remontar o endereço pede para revogar, sem etiqueta", () => {
    const situacao = situacaoDoLink({ ...LINK, estado: "ativo", token: null });

    expect(situacao?.rotulo).toBeUndefined();
    expect(situacao?.detalhe).toContain("Revogue para gerar outro");
  });

  it("expirado diz quando venceu, sem etiqueta", () => {
    const situacao = situacaoDoLink({ ...LINK, estado: "expirado" });

    expect(situacao?.rotulo).toBeUndefined();
    expect(situacao?.detalhe).toContain("expirou em 21/12/2026");
  });

  it("sem link ou revogado, não há situação", () => {
    expect(situacaoDoLink(null)).toBeUndefined();
    expect(situacaoDoLink({ ...LINK, estado: "revogado" })).toBeUndefined();
  });
});
