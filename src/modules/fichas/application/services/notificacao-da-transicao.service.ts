import type { NotificadorPort } from "@/modules/fichas/application/ports/out/notificador.provider";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export async function notificando<T>(
  notificador: NotificadorPort,
  fichaId: string,
  transicao: Promise<Result<T, AppError>>,
): Promise<Result<T, AppError>> {
  const feita = await transicao;
  if (!feita.ok) return feita;

  const notificada = await notificador.notificar(fichaId);
  if (!notificada.ok) {
    console.error("Falha ao notificar sobre a Ficha", fichaId, notificada.error);
  }
  return feita;
}
