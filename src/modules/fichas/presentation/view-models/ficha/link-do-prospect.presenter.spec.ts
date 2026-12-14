import { linkParaEnviar, situacaoDoLink } from "./link-do-prospect.presenter";

const LINK = {
  geradoPorNome: "Marta",
  geradoEm: "2026-12-14T12:00:00Z",
  expiraEm: "2026-12-21T12:00:00Z",
};

describe("link do prospect", () => {
  it("monta o endereço e a mensagem sugerida com ele", () => {
    const { url, mensagem } = linkParaEnviar("https://sistema.exemplo", "abc");

    expect(url).toBe("https://sistema.exemplo/ficha/abc");
    expect(mensagem).toContain(url);
    expect(mensagem).toContain("7 dias");
  });

  it.each([
    ["ativo", "Ativo", "Expira em 21/12/2026"],
    ["expirado", "Expirado", "Expirou em 21/12/2026"],
    ["revogado", "Revogado", "Não abre mais a Ficha."],
  ] as const)("no estado %s diz a situação e a validade", (estado, rotulo, trecho) => {
    const situacao = situacaoDoLink({ ...LINK, estado });

    expect(situacao?.rotulo).toBe(rotulo);
    expect(situacao?.detalhe).toContain("Gerado por Marta");
    expect(situacao?.detalhe).toContain(trecho);
  });

  it("sem link, não há situação", () => {
    expect(situacaoDoLink(null)).toBeUndefined();
  });
});
