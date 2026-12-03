import { useState } from "react";

import { useAnuncioDaLista } from "../anuncio-da-lista/use-anuncio-da-lista.hook";
import { useAcaoComPendente } from "../use-acao-com-pendente.hook";
import { desativarUsuarioAction } from "./desativar-usuario.actions";

export function useDesativarUsuario(usuarioId: string, nome: string) {
  const anunciar = useAnuncioDaLista();
  const [confirmando, setConfirmando] = useState(false);
  const [devolverFoco, setDevolverFoco] = useState(false);
  const { pendente, erro, executar } = useAcaoComPendente(
    "Não foi possível desativar agora. Tente novamente.",
  );

  const fecharConfirmacao = () => {
    setConfirmando(false);
    setDevolverFoco(true);
  };

  const aoConfirmar = async () => {
    if (pendente) return;
    const desativou = await executar(() => desativarUsuarioAction({ usuarioId }));
    if (!desativou) {
      if (confirmando) fecharConfirmacao();
      return;
    }
    setConfirmando(false);
    anunciar(`Desativação de ${nome} concluída.`, { focarLista: true });
  };

  return {
    confirmando,
    devolverFoco,
    pendente,
    erro,
    aoPedirConfirmacao: () => {
      setDevolverFoco(false);
      setConfirmando(true);
    },
    aoCancelar: () => {
      if (!pendente) fecharConfirmacao();
    },
    aoConfirmar,
  };
}
