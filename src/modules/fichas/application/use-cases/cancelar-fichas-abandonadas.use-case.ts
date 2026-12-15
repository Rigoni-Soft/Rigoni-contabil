import type { CancelarFichasAbandonadasPort } from "@/modules/fichas/application/ports/in/cancelar-fichas-abandonadas.provider";
import type { ProspectRepository } from "@/modules/fichas/application/ports/out/prospect.repository";
import type { AppError } from "@/shared/errors/app.error";
import { ok, type Result } from "@/shared/kernel/result";

export class CancelarFichasAbandonadas implements CancelarFichasAbandonadasPort {
  constructor(private readonly prospects: ProspectRepository) {}

  async execute(): Promise<Result<{ canceladas: number }, AppError>> {
    const feito = await this.prospects.cancelarAbandonadas();
    return feito.ok ? ok({ canceladas: feito.value }) : feito;
  }
}
