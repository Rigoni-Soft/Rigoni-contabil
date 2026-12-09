import { abrirModal, fecharModal } from "@/presentation/lib/modal-por-id";
import type { PapelAlteravel } from "@/modules/usuarios/application/ports/out/alteracao-papel.provider";
import { PAPEL_LABEL } from "@/shared/kernel/papeis";

import { useAnuncioDaLista } from "../anuncio-da-lista/anuncio-da-lista.context";
import { useAcaoComPendente } from "../use-acao-com-pendente.hook";
import { alterarPapelUsuarioAction } from "./alterar-papel.actions";

export function useAlterarPapel(usuarioId: string, papel: PapelAlteravel, nome: string) {
  const painelId = `papel-${usuarioId}`;
  const anunciar = useAnuncioDaLista();
  const { pendente, erro, executar, limparErro } = useAcaoComPendente(
    "Não foi possível alterar o papel agora. Tente novamente.",
  );

  return {
    painelId,
    pendente,
    erro,
    aoAbrir: () => {
      limparErro();
      abrirModal(painelId);
    },
    aoFechar: () => fecharModal(painelId),
    aoConfirmar: async () => {
      if (pendente) return;
      if (!(await executar(() => alterarPapelUsuarioAction({ usuarioId, papel })))) return;
      fecharModal(painelId);
      anunciar(`${nome} agora é ${PAPEL_LABEL[papel]}.`, { focarLista: true });
    },
  };
}
