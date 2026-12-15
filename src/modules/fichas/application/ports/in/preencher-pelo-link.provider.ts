import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

type AcaoDoProspect =
  | { acao: "aceitar"; declaraAutorizacao: boolean }
  | { acao: "identificar"; nome: string; contato: string }
  | { acao: "salvar_passo"; passo: string; dados: Record<string, unknown> }
  | { acao: "atribuir_atividade"; cnae: string; principal: boolean }
  | { acao: "remover_atividade"; cnae: string }
  | { acao: "enviar" };

export type PreencherPeloLinkInput = { token: string } & AcaoDoProspect;

export interface PreencherPeloLinkPort {
  execute(input: PreencherPeloLinkInput): Promise<Result<void, AppError>>;
}
