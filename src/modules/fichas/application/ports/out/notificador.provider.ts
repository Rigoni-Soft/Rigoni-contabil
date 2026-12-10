import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type EventoDeFicha = { tipo: "ficha_enviada"; fichaId: string };

export interface NotificadorPort {
  notificar(evento: EventoDeFicha): Promise<Result<void, AppError>>;
}
