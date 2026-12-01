import type { ListarSetoresPort } from "@/modules/setores/application/ports/in/listar-setores.provider";

export class SetorEhRecepcao {
  constructor(private readonly setores: ListarSetoresPort) {}

  async execute(setor: string): Promise<boolean> {
    const listados = await this.setores.execute();
    return !listados.ok || listados.value.recepcao === setor;
  }
}
