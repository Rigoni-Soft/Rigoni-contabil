import { useState } from "react";

import { abrirModal, fecharModal } from "@/presentation/lib/modal-por-id";
import type { TrabalhoDaPessoa } from "@/modules/usuarios/application/ports/out/desativacao.provider";

import { useAnuncioDaLista } from "../anuncio-da-lista/anuncio-da-lista.context";
import { useAcaoComPendente } from "../use-acao-com-pendente.hook";
import { contarTrabalhoDaPessoaAction, desativarUsuarioAction } from "./desativar-usuario.actions";

const FALHA_NAS_CONTAGENS = "Não foi possível contar agora. Feche e tente novamente.";

export function useDesativarUsuario(usuarioId: string, nome: string) {
  const painelId = `desativar-${usuarioId}`;
  const anunciar = useAnuncioDaLista();
  const [contagens, setContagens] = useState<TrabalhoDaPessoa>();
  const [falhaNasContagens, setFalhaNasContagens] = useState<string>();
  const { pendente, erro, executar, limparErro } = useAcaoComPendente(
    "Não foi possível desativar agora. Tente novamente.",
  );

  const contar = async () => {
    try {
      const resultado = await contarTrabalhoDaPessoaAction({ usuarioId });
      if (resultado.ok) return setContagens(resultado.data);
      setFalhaNasContagens(resultado.error.message);
    } catch {
      setFalhaNasContagens(FALHA_NAS_CONTAGENS);
    }
  };

  return {
    painelId,
    pendente,
    erro,
    contagens,
    falhaNasContagens,
    aoAbrir: () => {
      limparErro();
      setContagens(undefined);
      setFalhaNasContagens(undefined);
      abrirModal(painelId);
      return contar();
    },
    aoFechar: () => fecharModal(painelId),
    aoConfirmar: async () => {
      if (pendente) return;
      if (!(await executar(() => desativarUsuarioAction({ usuarioId })))) return;
      fecharModal(painelId);
      anunciar(`Desativação de ${nome} concluída.`, { focarLista: true });
    },
  };
}
