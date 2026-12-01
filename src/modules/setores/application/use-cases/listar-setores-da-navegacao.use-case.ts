import type {
  AtorDaNavegacaoDto,
  ListarSetoresDaNavegacaoPort,
  SetorDaNavegacaoDto,
} from "@/modules/setores/application/ports/in/listar-setores-da-navegacao.provider";
import type { ListarSetoresPort } from "@/modules/setores/application/ports/in/listar-setores.provider";

export class ListarSetoresDaNavegacao implements ListarSetoresDaNavegacaoPort {
  constructor(private readonly setores: ListarSetoresPort) {}

  async execute(ator: AtorDaNavegacaoDto): Promise<SetorDaNavegacaoDto[]> {
    const listados = await this.setores.execute();
    if (!listados.ok) return [];
    return listados.value.ativos
      .filter((setor) => ator.papel === "admin" || setor.slug === ator.setor)
      .map(({ slug, nome }) => ({ slug, nome }));
  }
}
