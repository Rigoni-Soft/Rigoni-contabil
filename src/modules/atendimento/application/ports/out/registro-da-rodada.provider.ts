import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

/** `rodada` é o aviso e os alertas do Cliente; `das` é o envio da guia. */
export type TarefaDaRodada = "rodada" | "das";

export interface RegistroDaRodadaPort {
  atendidos(dia: string, tarefa: TarefaDaRodada): Promise<Result<Set<string>, AppError>>;
  /** `false` quando outra execução já pegou essa tarefa do Cliente nesse dia. */
  reivindicar(
    dia: string,
    clienteId: string,
    tarefa: TarefaDaRodada,
  ): Promise<Result<boolean, AppError>>;
}
