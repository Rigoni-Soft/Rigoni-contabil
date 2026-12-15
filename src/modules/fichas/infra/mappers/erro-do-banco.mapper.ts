import type { AppError } from "@/shared/errors/app.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";

export const PG_SEM_PERMISSAO = "42501";
export const PG_NAO_ENCONTRADO = "P0002";
export const PG_ESTADO_INVALIDO = "55000";
export const PG_VIOLACAO_DE_CHECK = "23514";
export const PG_LIMITE_EXCEDIDO = "54000";
export const PG_PARAMETRO_INVALIDO = "22023";
export const PG_CONFLITO_DE_ESCRITA = "P0409";
export const PG_VIOLACAO_DE_UNICIDADE = "23505";

export function erroDoBanco(
  codigo: string | undefined,
  porCodigo: Record<string, AppError>,
  falhaDeGravacao: string,
): AppError {
  return porCodigo[codigo ?? ""] ?? new PersistenciaError(falhaDeGravacao);
}
