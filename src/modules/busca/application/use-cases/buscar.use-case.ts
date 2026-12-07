import type {
  BuscarPort,
  GrupoDaBusca,
} from "@/modules/busca/application/ports/in/buscar.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { padroesDaBusca, type FonteDeBuscaPort, type ItemDaBusca } from "@/shared/kernel/busca";
import { err, ok, type Result } from "@/shared/kernel/result";
import {
  contarCaracteres,
  semAcento,
  TAMANHO_MAXIMO_DO_TERMO_DE_BUSCA,
  TAMANHO_MINIMO_DO_TERMO_DE_BUSCA,
} from "@/shared/kernel/texto";

export const LIMITE_POR_TIPO = 20;

type RespostaDaFonte = { tipo: string; resultado: Result<ItemDaBusca[], AppError> };

function acrescentarGrupo(
  acumulado: Result<GrupoDaBusca[], AppError>,
  { tipo, resultado }: RespostaDaFonte,
): Result<GrupoDaBusca[], AppError> {
  if (!acumulado.ok) return acumulado;
  if (!resultado.ok) return err(resultado.error);
  if (resultado.value.length === 0) return acumulado;
  const itens = resultado.value.slice(0, LIMITE_POR_TIPO);
  const temMais = resultado.value.length > LIMITE_POR_TIPO;
  return ok([...acumulado.value, { tipo, itens, temMais }]);
}

export class Buscar implements BuscarPort {
  constructor(private readonly fontes: readonly FonteDeBuscaPort[]) {}

  async execute(termo: string): Promise<Result<GrupoDaBusca[], AppError>> {
    if (contarCaracteres(termo) > TAMANHO_MAXIMO_DO_TERMO_DE_BUSCA) {
      return err(new ValidationError("Termo longo demais."));
    }
    const caracteres = contarCaracteres(semAcento(termo).trim());
    if (caracteres < TAMANHO_MINIMO_DO_TERMO_DE_BUSCA) return ok([]);

    const consulta = { padroes: padroesDaBusca(termo), limite: LIMITE_POR_TIPO + 1 };
    const respostas = await Promise.all(
      this.fontes.map(async (fonte) => ({
        tipo: fonte.tipo,
        resultado: await fonte.buscar(consulta),
      })),
    );

    return respostas.reduce<Result<GrupoDaBusca[], AppError>>(acrescentarGrupo, ok([]));
  }
}
