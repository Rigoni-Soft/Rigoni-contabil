import type { NomesDeAtoresPort } from "@/modules/auditoria/application/ports/out/nomes-de-atores.provider";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

type ResolverNomes = {
  execute(ids: readonly string[]): Promise<Result<Record<string, string>, AppError>>;
};

/** Implementa a porta chamando a porta IN do módulo usuarios, que o `main` entrega (arquitetura §3.11). */
export class NomesDeAtoresViaUsuariosGateway implements NomesDeAtoresPort {
  constructor(private readonly usuarios: ResolverNomes) {}

  resolver(ids: readonly string[]): Promise<Result<Record<string, string>, AppError>> {
    return this.usuarios.execute(ids);
  }
}
