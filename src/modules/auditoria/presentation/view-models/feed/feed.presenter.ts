import type { RegistroDoFeedDto } from "@/modules/auditoria/application/dtos/registro-acao.dto";
import { FUSO_DE_NEGOCIO } from "@/shared/kernel/mes-atual";
import { rotuloDoSetor } from "@/shared/kernel/setores";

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
