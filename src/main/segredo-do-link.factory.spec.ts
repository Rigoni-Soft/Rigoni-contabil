import { exigirSegredoDoLink, SEGREDO_DO_LINK_PLACEHOLDER } from "./segredo-do-link.factory";

describe("exigirSegredoDoLink", () => {
  it("em produção recusa o segredo de desenvolvimento", () => {
    expect(() => exigirSegredoDoLink(SEGREDO_DO_LINK_PLACEHOLDER, true)).toThrow(
      "FICHA_LINK_SEGREDO",
    );
  });

  it("aceita o segredo real em produção e o de desenvolvimento fora dela", () => {
    expect(exigirSegredoDoLink("real", true)).toBe("real");
    expect(exigirSegredoDoLink(SEGREDO_DO_LINK_PLACEHOLDER, false)).toBe(
      SEGREDO_DO_LINK_PLACEHOLDER,
    );
  });
});
