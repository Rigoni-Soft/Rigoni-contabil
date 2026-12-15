import { identificarDocumento } from "./identificacao-do-documento.service";

describe("identificarDocumento", () => {
  it("documento da empresa não leva sócio nem rótulo", () => {
    const resultado = identificarDocumento("contrato_social", "ignorado", "ignorado");

    expect(resultado.ok && resultado.value).toEqual({ socioRef: null, rotulo: null });
  });

  it("documento de sócio exige a referência do sócio e a apara", () => {
    const resultado = identificarDocumento("rg_e_cpf", "  socio-1  ", undefined);

    expect(resultado.ok && resultado.value).toEqual({ socioRef: "socio-1", rotulo: null });
  });

  it.each([undefined, "", "   ", "x".repeat(65)])(
    "documento de sócio recusa a referência %p",
    (socioRef) => {
      const resultado = identificarDocumento("cnh", socioRef, undefined);

      expect(resultado.ok).toBe(false);
      expect(!resultado.ok && resultado.error.message).toBe("Informe de qual sócio é o documento.");
    },
  );

  it("'outros' exige o rótulo e o apara", () => {
    const resultado = identificarDocumento("outros", undefined, "  Procuração do banco ");

    expect(resultado.ok && resultado.value).toEqual({
      socioRef: null,
      rotulo: "Procuração do banco",
    });
  });

  it.each([undefined, "", "  ", "x".repeat(81)])("'outros' recusa o rótulo %p", (rotulo) => {
    const resultado = identificarDocumento("outros", undefined, rotulo);

    expect(resultado.ok).toBe(false);
    expect(!resultado.ok && resultado.error.message).toBe(
      "Dê um nome ao documento (até 80 caracteres).",
    );
  });

  it("aceita exatamente os tamanhos máximos", () => {
    expect(identificarDocumento("rg_e_cpf", "x".repeat(64), undefined).ok).toBe(true);
    expect(identificarDocumento("outros", undefined, "x".repeat(80)).ok).toBe(true);
  });
});
