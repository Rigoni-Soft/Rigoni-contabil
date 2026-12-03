import type { PapelAlteravel } from "@/modules/usuarios/application/ports/out/alteracao-papel.provider";
import { PAPEL_LABEL } from "@/shared/kernel/papeis";

import { useAnuncioDaLista } from "../anuncio-da-lista/use-anuncio-da-lista.hook";
import { useAcaoComPendente } from "../use-acao-com-pendente.hook";
import { alterarPapelUsuarioAction } from "./alterar-papel.actions";

export function useAlterarPapel(usuarioId: string, papel: PapelAlteravel, nome: string) {
  const anunciar = useAnuncioDaLista();
  const { pendente, erro, executar } = useAcaoComPendente(
    "Não foi possível alterar o papel agora. Tente novamente.",
  );

  return {
    pendente,
    erro,
    aoAlterar: async () => {
      if (pendente) return;
      if (await executar(() => alterarPapelUsuarioAction({ usuarioId, papel }))) {
        anunciar(`${nome} agora é ${PAPEL_LABEL[papel]}.`);
      }
    },
  };
}
