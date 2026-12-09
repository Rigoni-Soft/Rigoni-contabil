import { PerfilPage } from "@/presentation/components/pages/perfil.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import { exigirSessao } from "@/presentation/view-models/shell/shell.server";
import { VoltarAoHistoricoContainer } from "@/presentation/view-models/shell/voltar-ao-historico.container";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { AvatarDaContaContainer } from "@/modules/usuarios/presentation/view-models/avatar/avatar-da-conta.container";
import { TrocarSenhaContainer } from "@/modules/usuarios/presentation/view-models/trocar-senha/trocar-senha.container";

export default async function Page() {
  const sessao = await exigirSessao();

  return (
    <PerfilPage
      nome={sessao.nome}
      email={sessao.email}
      papel={sessao.papel}
      setor={sessao.setor}
      setorRotulo={sessao.setorRotulo}
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      voltar={<VoltarAoHistoricoContainer />}
      avatar={
        <AvatarDaContaContainer
          papel={sessao.papel}
          setor={sessao.setor}
          avatarAtualizadoEm={sessao.avatarAtualizadoEm}
        />
      }
      formulario={<TrocarSenhaContainer />}
    />
  );
}
