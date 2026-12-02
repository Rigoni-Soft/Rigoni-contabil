import type { AtorEncontradoDto } from "@/modules/auditoria/application/dtos/ator-encontrado.dto";
import type { RegistroDoFeedDto } from "@/modules/auditoria/application/dtos/registro-acao.dto";
import { FUSO_DE_NEGOCIO } from "@/shared/kernel/mes-atual";
import { PAPEL_LABEL } from "@/shared/kernel/papeis";
import { rotuloDoSetor } from "@/shared/kernel/setores";
import { contarCaracteres, TAMANHO_MINIMO_DO_TERMO_DE_BUSCA } from "@/shared/kernel/texto";

const DETALHE_SEM_SETOR = "Ações automáticas";

export function atorParaOpcao(ator: AtorEncontradoDto, rotulosDeSetor: Record<string, string>) {
  const { id, nome, setor, papel } = ator;
  const detalhe =
    setor && papel
      ? `${rotuloDoSetor(rotulosDeSetor, setor)} · ${PAPEL_LABEL[papel] ?? papel}`
      : DETALHE_SEM_SETOR;
  return { id, nome, detalhe };
}

export function orientacaoDoTermo(termo: string, buscou: boolean, achou: boolean): string {
  const tamanho = contarCaracteres(termo.trim());
  if (tamanho === 0) return "";
  if (tamanho < TAMANHO_MINIMO_DO_TERMO_DE_BUSCA) {
    return `Digite ao menos ${TAMANHO_MINIMO_DO_TERMO_DE_BUSCA} letras.`;
  }
  return buscou && !achou ? "Nenhum usuário encontrado." : "";
}

export type RegistroAcaoView = {
  id: string;
  ator: string;
  setor: string;
  acao: string;
  alvo: string;
  resultado: string;
  dataHora: string;
};

export function registroAcaoParaView(
  registro: RegistroDoFeedDto,
  rotulosDeSetor: Record<string, string> = {},
): RegistroAcaoView {
  const { atorNome, ...restante } = registro;
  return {
    ...restante,
    ator: atorNome,
    setor: rotuloDoSetor(rotulosDeSetor, registro.setor),
    dataHora: new Date(registro.dataHora).toLocaleString("pt-BR", {
      timeZone: FUSO_DE_NEGOCIO,
    }),
  };
}
