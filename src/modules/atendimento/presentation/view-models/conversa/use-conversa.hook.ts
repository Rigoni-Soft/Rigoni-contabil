import { useMemo } from "react";

import type { ConversaVista } from "@/modules/atendimento/application/ports/in/obter-conversa.provider";
import { conversaParaView } from "@/modules/atendimento/presentation/view-models/conversa/conversa.presenter";
import {
  useConversaQuery,
  useTransferenciaConcluida,
} from "@/modules/atendimento/presentation/view-models/conversa/conversa.queries";

const SEM_ROTULOS: Record<string, string> = {};

export function useConversa(
  atendimentoId: string,
  initialData: ConversaVista,
  rotulosDeSetor: Record<string, string> = SEM_ROTULOS,
) {
  const transferencia = useTransferenciaConcluida(atendimentoId);
  const query = useConversaQuery(atendimentoId, initialData, !transferencia);
  const conversa = useMemo(
    () => conversaParaView(query.data, rotulosDeSetor),
    [query.data, rotulosDeSetor],
  );

  return {
    conversa,
    transferidoPara: transferencia
      ? conversa.setoresDestino.find((s) => s.valor === transferencia.setorDestino)?.rotulo
      : undefined,
    transferido: transferencia !== undefined,
    erroDeLeitura: query.isError && !transferencia,
  };
}
