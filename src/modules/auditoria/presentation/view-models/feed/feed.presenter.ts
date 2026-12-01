import type { RegistroAcaoDto } from "@/modules/auditoria/application/dtos/registro-acao.dto";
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
  registro: RegistroAcaoDto,
  rotulosDeSetor: Record<string, string> = {},
): RegistroAcaoView {
  return {
    ...registro,
    setor: rotuloDoSetor(rotulosDeSetor, registro.setor),
    dataHora: new Date(registro.dataHora).toLocaleString("pt-BR", {
      timeZone: FUSO_DE_NEGOCIO,
    }),
  };
}
