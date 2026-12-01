import type { ListarSetoresPort } from "@/modules/setores/application/ports/in/listar-setores.provider";
import type { SetorEhRecepcaoPort } from "@/modules/setores/application/ports/in/setor-eh-recepcao.provider";

export class SetorEhRecepcao implements SetorEhRecepcaoPort {
  constructor(private readonly setores: ListarSetoresPort) {}

  async execute(setor: string): Promise<boolean> {
    const listados = await this.setores.execute();
    return !listados.ok || listados.value.recepcao === setor;
  }
}
