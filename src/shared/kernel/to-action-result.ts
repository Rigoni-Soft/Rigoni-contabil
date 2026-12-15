import type { ActionResult } from "@/shared/dtos/action-result.dto";
import type { AppError } from "@/shared/errors/app.error";
import { ValidationError } from "@/shared/errors/validation.error";
import type { Result } from "@/shared/kernel/result";

export const ENTRADA_INVALIDA = {
  ok: false,
  error: { code: "VALIDATION_ERROR", message: "Dados inválidos." },
} as const;

/** Resultado de um caso de uso que só confirma: devolve `data: null` em vez do valor. */
export function semDados(resultado: Result<unknown, AppError>): ActionResult<null> {
  return resultado.ok ? { ok: true, data: null } : toActionResult(resultado);
}

export function toActionResult<T>(resultado: Result<T, AppError>): ActionResult<T> {
  if (resultado.ok) return { ok: true, data: resultado.value };

  const { error } = resultado;
  return {
    ok: false,
    error: {
      code: error.code,
      message: error.message,
      ...(error instanceof ValidationError && error.fields ? { fields: error.fields } : {}),
    },
  };
}
