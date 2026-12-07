import type {
  BuscarPort,
  GrupoDaBusca,
} from "@/modules/busca/application/ports/in/buscar.provider";
import type { AppError } from "@/shared/errors/app.error";
import { padroesDaBusca, type FonteDeBusca } from "@/shared/kernel/busca";
import { err, ok, type Result } from "@/shared/kernel/result";
import { contarCaracteres, TAMANHO_MINIMO_DO_TERMO_DE_BUSCA } from "@/shared/kernel/texto";

export const LIMITE_POR_TIPO = 20;

export class Buscar implements BuscarPort {
  constructor(private readonly fontes: readonly FonteDeBusca[]) {}

  async execute(termo: string): Promise<Result<GrupoDaBusca[], AppError>> {
    const aparado = termo.trim();
    if (contarCaracteres(aparado) < TAMANHO_MINIMO_DO_TERMO_DE_BUSCA) return ok([]);

    const consulta = { padroes: padroesDaBusca(aparado), limite: LIMITE_POR_TIPO + 1 };
    const respostas = await Promise.all(
      this.fontes.map(async (fonte) => ({ fonte, resultado: await fonte.buscar(consulta) })),
    );

    const grupos: GrupoDaBusca[] = [];
    for (const { fonte, resultado } of respostas) {
      if (!resultado.ok) return err(resultado.error);
      if (resultado.value.length === 0) continue;
      grupos.push({
        tipo: fonte.tipo,
        itens: resultado.value.slice(0, LIMITE_POR_TIPO),
        temMais: resultado.value.length > LIMITE_POR_TIPO,
      });
    }
    return ok(grupos);
  }
}
