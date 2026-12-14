import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type GerirLinkDaFichaInput = { fichaId: string; acao: "gerar" | "revogar" | "reabrir" };
export type GerirLinkDaFichaOutput = { token: string | null };

export interface GerirLinkDaFichaPort {
  execute(input: GerirLinkDaFichaInput): Promise<Result<GerirLinkDaFichaOutput, AppError>>;
}
