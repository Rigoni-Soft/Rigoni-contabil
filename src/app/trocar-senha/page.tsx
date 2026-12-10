import { redirect } from "next/navigation";

import { TrocarSenhaPage } from "@/presentation/components/pages/trocar-senha.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import { carregarSessao } from "@/presentation/view-models/shell/shell.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { TrocarSenhaContainer } from "@/modules/usuarios/presentation/view-models/trocar-senha/trocar-senha.container";

export default async function Page() {
  const sessao = await carregarSessao();
  if (!sessao) redirect("/login");
  if (!sessao.precisaTrocarSenha) redirect("/perfil");

  return (
    <TrocarSenhaPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      formulario={<TrocarSenhaContainer />}
    />
  );
}
