import { redirect } from "next/navigation";

import { LinhaDoTempoDaFicha } from "@/presentation/components/organisms/linha-do-tempo-da-ficha.component";
import { FichaPage } from "@/presentation/components/pages/ficha.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { FichaProviderContainer } from "@/modules/fichas/presentation/view-models/ficha/ficha-provider.container";
import { PassoDaFichaContainer } from "@/modules/fichas/presentation/view-models/ficha/passo-da-ficha.container";
import { TrilhaDaFichaContainer } from "@/modules/fichas/presentation/view-models/ficha/trilha-da-ficha.container";
import { ROTA_FICHAS } from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.presenter";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { pode } from "@/shared/kernel/acesso-ao-cliente";

export default async function Page() {
  const sessao = await exigirSessao();
  if (!pode(sessao, "criar_ficha_de_abertura")) redirect(ROTA_FICHAS);

  const navegacao = await carregarSetoresDaNavegacao();

  return (
    <FichaProviderContainer
      ficha={{
        id: null,
        estado: "rascunho",
        passos: {},
        veValores: pode(sessao, "ver_valores_da_ficha"),
      }}
    >
      <FichaPage
        header={
          <CabecalhoDoShellContainer
            sessao={sessao}
            sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
          />
        }
        nav={<ShellNavContainer setores={navegacao} />}
        titulo="Ficha de abertura"
        voltarHref={ROTA_FICHAS}
        trilha={<TrilhaDaFichaContainer />}
        passo={<PassoDaFichaContainer />}
        linhaDoTempo={<LinhaDoTempoDaFicha eventos={[]} />}
      />
    </FichaProviderContainer>
  );
}
