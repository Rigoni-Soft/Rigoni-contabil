import { useState } from "react";

import { useAcaoComPendente } from "../use-acao-com-pendente.hook";
import { desativarUsuarioAction } from "./desativar-usuario.actions";

export function useDesativarUsuario(usuarioId: string) {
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
    await executar(() => desativarUsuarioAction({ usuarioId }));
    if (confirmando) fecharConfirmacao();
  };

  return {
    confirmando,
    devolverFoco,
    pendente,
    erro,
    aoPedirConfirmacao: () => setConfirmando(true),
    aoCancelar: () => {
      if (!pendente) fecharConfirmacao();
    },
    aoConfirmar,
  };
}
