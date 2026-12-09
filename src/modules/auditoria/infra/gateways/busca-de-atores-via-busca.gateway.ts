import type { AtoresEncontradosDto } from "@/modules/auditoria/application/dtos/ator-encontrado.dto";
import type { BuscaDeAtoresPort } from "@/modules/auditoria/application/ports/out/busca-de-atores.provider";
import type { AppError } from "@/shared/errors/app.error";
import { TIPO_PESSOA, type ItemDaBusca } from "@/shared/kernel/busca";
import { ok, type Result } from "@/shared/kernel/result";

type Grupo = { tipo: string; itens: ItemDaBusca[]; temMais: boolean };
type Busca = { execute(termo: string): Promise<Result<Grupo[], AppError>> };

export class BuscaDeAtoresViaBuscaGateway implements BuscaDeAtoresPort {
  constructor(private readonly busca: Busca) {}

  async buscar(termo: string): Promise<Result<AtoresEncontradosDto, AppError>> {
    const grupos = await this.busca.execute(termo);
    if (!grupos.ok) return grupos;
    const pessoas = grupos.value.find((grupo) => grupo.tipo === TIPO_PESSOA);
    const atores = (pessoas?.itens ?? []).map(({ id, titulo, dados }) => ({
      id,
      nome: titulo,
      setor: dados?.setor,
      papel: dados?.papel,
    }));
    return ok({ atores, temMais: pessoas?.temMais ?? false });
  }
}
