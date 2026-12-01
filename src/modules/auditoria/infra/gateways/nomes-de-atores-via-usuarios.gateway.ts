import type { NomesDeAtoresPort } from "@/modules/auditoria/application/ports/out/nomes-de-atores.provider";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

type ResolverNomes = {
  execute(ids: readonly string[]): Promise<Result<Record<string, string>, AppError>>;
};

export class NomesDeAtoresViaUsuariosGateway implements NomesDeAtoresPort {
  constructor(private readonly usuarios: ResolverNomes) {}

  resolver(ids: readonly string[]): Promise<Result<Record<string, string>, AppError>> {
    return this.usuarios.execute(ids);
  }
}
