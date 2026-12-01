import { linhasNumeradas, paginar } from "@/modules/atendimento/domain/services/paginacao.service";
import { setoresDoCliente } from "@/modules/atendimento/domain/services/transferencia.service";
import type { SetorOferecido } from "@/modules/atendimento/domain/value-objects/setor-oferecido.vo";

export const SETORES_POR_PAGINA = 5;

export function setoresDaUra(
  ativos: readonly SetorOferecido[],
  regimeDoCliente: string | null,
): SetorOferecido[] {
  return setoresDoCliente(ativos, regimeDoCliente).filter((setor) => !setor.recepcao);
}

export function listaDeSetores(setores: SetorOferecido[], pagina: number): string {
  const exibida = paginar(setores, pagina, SETORES_POR_PAGINA);
  const linhas = linhasNumeradas(exibida, (setor) => setor.nome);
  return (
    `Com qual setor você quer falar? (página ${exibida.pagina} de ${exibida.total})\n${linhas}\n` +
    "Digite *0* se não souber o setor, para falar com a recepção.\nDigite *menu* para voltar."
  );
}
