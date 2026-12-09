import type { NotificadorPort } from "@/modules/fichas/application/ports/out/notificador.provider";
import { ok } from "@/shared/kernel/result";

export class NotificadorNuloGateway implements NotificadorPort {
  async notificar(): ReturnType<NotificadorPort["notificar"]> {
    return ok(undefined);
  }
}
