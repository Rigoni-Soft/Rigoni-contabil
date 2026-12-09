import type { ClienteSemResponsavelDto } from "@/modules/clientes/application/ports/in/carteira-sem-responsavel.provider";
import { FUSO_DE_NEGOCIO } from "@/shared/kernel/mes-atual";
import { SEM_RESPONSAVEL_ID, SEM_RESPONSAVEL_LABEL } from "@/shared/kernel/responsavel";

export const BUCKET_SEM_RESPONSAVEL = SEM_RESPONSAVEL_ID.replace("_", "-");

const VAZIO = "—";

export function cartaoSemResponsavel(quantidade: number, totalClientes: number) {
  return {
    cards: [
      {
        id: BUCKET_SEM_RESPONSAVEL,
        titulo: SEM_RESPONSAVEL_LABEL,
        cor: quantidade > 0 ? ("atencao" as const) : ("informativo" as const),
        quantidade,
        total: Math.max(totalClientes, quantidade),
        clientes: [],
        mensagemVazia: "Nenhum Cliente sem responsável.",
      },
    ],
    grupo: { titulo: "Responsáveis", cardIds: [BUCKET_SEM_RESPONSAVEL] },
  };
}

export function linhasSemResponsavel(linhas: ClienteSemResponsavelDto[]) {
  return linhas.map(({ clienteId, empresa, cnpj, semResponsavelDesde, retiradoPor }) => ({
    clienteId,
    empresa,
    cnpj,
    retirada: {
      desde: semResponsavelDesde
        ? new Date(semResponsavelDesde).toLocaleDateString("pt-BR", { timeZone: FUSO_DE_NEGOCIO })
        : VAZIO,
      por: retiradoPor ?? VAZIO,
    },
  }));
}
