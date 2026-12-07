import type {
  ListarSetoresDaNavegacaoPort,
  SetorDaNavegacaoDto,
} from "@/modules/setores/application/ports/in/listar-setores-da-navegacao.provider";
import type { ListarSetoresPort } from "@/modules/setores/application/ports/in/listar-setores.provider";
import type { SessaoPort } from "@/modules/setores/application/ports/out/sessao.provider";
import { PAPEL_ADMIN } from "@/shared/kernel/papeis";
import { SETOR_ADM } from "@/shared/kernel/setores";

export class ListarSetoresDaNavegacao implements ListarSetoresDaNavegacaoPort {
  constructor(
    private readonly setores: ListarSetoresPort,
    private readonly sessao: SessaoPort,
  ) {}

  async execute(): Promise<SetorDaNavegacaoDto[]> {
    const ator = await this.sessao.usuarioAtual();
    if (!ator) return [];
    const listados = await this.setores.execute();
    if (!listados.ok) return [];
    return listados.value.ativos
      .filter((setor) =>
        // A tela do ADM é só de quem é do ADM: o Admin não ganha o atalho.
        ator.papel === PAPEL_ADMIN ? setor.slug !== SETOR_ADM : setor.slug === ator.setor,
      )
      .map(({ slug, nome }) => ({ slug, nome }));
  }
}
