import { formatarCnpj } from "@/presentation/lib/cnpj-mask";
import { telefoneParaExibicao } from "@/presentation/lib/telefone-mask";
import type { ItemDaFilaVisto } from "@/modules/atendimento/application/ports/in/listar-fila.provider";
import { formatarEspera } from "@/shared/kernel/espera";
import { rotuloDoSetor } from "@/shared/kernel/setores";

export type ItemDaFilaView = {
  id: string;
  contato: string;
  empresa: string;
  cnpj: string | null;
  telefone: string;
  resumo: string | null;
  origem: string | null;
  dirigido: boolean;
  espera: string;
  assumivel: boolean;
};

type OpcoesDoItemDaFila = {
  agora?: number;
  usuarioId?: string;
  podeAssumir?: boolean;
  rotulosDeSetor?: Record<string, string>;
};

export function itemDaFilaParaView(
  item: ItemDaFilaVisto,
  { agora, usuarioId, podeAssumir = true, rotulosDeSetor = {} }: OpcoesDoItemDaFila = {},
): ItemDaFilaView {
  const filaDesdeMs = new Date(item.filaDesde).getTime();
  const dirigidoAUmUsuario = item.filaDoFuncionarioId !== null;
  const usuarioPodeAssumirEste = dirigidoAUmUsuario
    ? item.filaDoFuncionarioId === usuarioId
    : item.esperaComum;
  return {
    id: item.atendimentoId,
    contato: item.contato.contatoNome ?? "Contato não identificado",
    empresa: item.contato.empresa ?? "Cliente não identificado",
    cnpj: item.contato.cnpj ? formatarCnpj(item.contato.cnpj) : null,
    telefone: telefoneParaExibicao(item.telefone),
    resumo: item.resumo,
    origem: item.origem && textoDaOrigem(item.origem, rotulosDeSetor),
    dirigido: dirigidoAUmUsuario,
    espera: agora === undefined ? item.espera : formatarEspera(agora - filaDesdeMs),
    assumivel: podeAssumir && usuarioPodeAssumirEste,
  };
}

function textoDaOrigem(
  { setor, nome }: NonNullable<ItemDaFilaVisto["origem"]>,
  rotulosDeSetor: Record<string, string>,
): string {
  return `Transferido de ${rotuloDoSetor(rotulosDeSetor, setor)}${nome ? ` por ${nome}` : ""}`;
}
