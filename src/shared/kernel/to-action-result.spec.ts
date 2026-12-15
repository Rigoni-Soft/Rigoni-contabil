import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok } from "@/shared/kernel/result";

import { ENTRADA_INVALIDA, semDados, toActionResult } from "./to-action-result";

describe("toActionResult", () => {
  it("converte ok mantendo o valor", () => {
    expect(toActionResult(ok({ id: "1" }))).toEqual({ ok: true, data: { id: "1" } });
  });

  it("preserva fields quando o erro é ValidationError", () => {
    const erro = new ValidationError("Dados de cliente inválidos", { cnpj: ["CNPJ inválido"] });

    const resultado = toActionResult(err(erro));

    expect(resultado).toEqual({
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Dados de cliente inválidos",
        fields: { cnpj: ["CNPJ inválido"] },
      },
    });
  });

  it("não inclui fields quando o erro não é ValidationError", () => {
    const resultado = toActionResult(err(new ForbiddenError("Só Admin.")));

    expect(resultado).toEqual({
      ok: false,
      error: { code: "FORBIDDEN", message: "Só Admin." },
    });
  });
});

describe("semDados", () => {
  it("confirma sem devolver o valor do caso de uso", () => {
    expect(semDados(ok({ interno: 1 }))).toEqual({ ok: true, data: null });
  });

  it("repassa a falha como toActionResult", () => {
    expect(semDados(err(new ForbiddenError("Só Admin.")))).toEqual({
      ok: false,
      error: { code: "FORBIDDEN", message: "Só Admin." },
    });
  });
});

describe("ENTRADA_INVALIDA", () => {
  it("é o resultado de validação que as actions devolvem para entrada malformada", () => {
    expect(ENTRADA_INVALIDA).toEqual({
      ok: false,
      error: { code: "VALIDATION_ERROR", message: "Dados inválidos." },
    });
  });
});
