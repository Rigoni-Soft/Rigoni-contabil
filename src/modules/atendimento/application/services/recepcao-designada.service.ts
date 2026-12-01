import type { SetoresProvider } from "@/modules/atendimento/application/ports/out/setores.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ok, type Result } from "@/shared/kernel/result";

export async function recepcaoDesignada(
  setores: SetoresProvider,
): Promise<Result<string | null, AppError>> {
  const ativos = await setores.ativos();
  if (!ativos.ok) return ativos;
  return ok(ativos.value.find((setor) => setor.recepcao)?.slug ?? null);
}
