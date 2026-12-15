import { estadoDoLink } from "./estado-do-link.service";

const AGORA = new Date("2026-12-15T12:00:00Z");

describe("estadoDoLink", () => {
  it("ativo enquanto a expiração está no futuro e sem revogação", () => {
    expect(estadoDoLink({ expiraEm: "2026-12-16T12:00:00Z", revogadoEm: null }, AGORA)).toBe(
      "ativo",
    );
  });

  it("expirado quando a expiração é agora ou passou", () => {
    expect(estadoDoLink({ expiraEm: "2026-12-15T12:00:00Z", revogadoEm: null }, AGORA)).toBe(
      "expirado",
    );
    expect(estadoDoLink({ expiraEm: "2026-12-10T12:00:00Z", revogadoEm: null }, AGORA)).toBe(
      "expirado",
    );
  });

  it("revogado vale mesmo com a expiração no futuro", () => {
    expect(
      estadoDoLink({ expiraEm: "2026-12-30T12:00:00Z", revogadoEm: "2026-12-14T12:00:00Z" }, AGORA),
    ).toBe("revogado");
  });

  it("revogado vence o expirado", () => {
    expect(
      estadoDoLink({ expiraEm: "2026-12-01T12:00:00Z", revogadoEm: "2026-12-02T12:00:00Z" }, AGORA),
    ).toBe("revogado");
  });
});
