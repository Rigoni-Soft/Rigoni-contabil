import { redirect } from "next/navigation";

import { LinhaDoTempoDaFicha } from "@/presentation/components/organisms/linha-do-tempo-da-ficha.component";
import { FichaPage } from "@/presentation/components/pages/ficha.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import {
  AcoesDaFichaContainer,
  EtapaDaFichaContainer,
} from "@/modules/fichas/presentation/view-models/ficha/acoes-da-ficha.container";
import { FichaProviderContainer } from "@/modules/fichas/presentation/view-models/ficha/ficha-provider.container";
import { carregarAcoesDaNovaFicha } from "@/modules/fichas/presentation/view-models/ficha/ficha.server";
import { LinkDoProspectContainer } from "@/modules/fichas/presentation/view-models/ficha/link-do-prospect.container";
import { PassoDaFichaContainer } from "@/modules/fichas/presentation/view-models/ficha/passo-da-ficha.container";
import { TrilhaDaFichaContainer } from "@/modules/fichas/presentation/view-models/ficha/trilha-da-ficha.container";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { PAPEL_ADMIN } from "@/shared/kernel/papeis";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

export default async function Page() {
  const sessao = await exigirSessao();
  if (!pode(sessao, "criar_ficha_de_abertura")) redirect(ROTA_FICHAS);

  const [navegacao, acoes] = await Promise.all([
    carregarSetoresDaNavegacao(),
    carregarAcoesDaNovaFicha(),
  ]);
  if (!acoes.ok) redirect(ROTA_FICHAS);

  return (
    <FichaProviderContainer
      ficha={{
        id: null,
        estado: "rascunho",
        enviaAoAdm: sessao.papel === PAPEL_ADMIN,
        passos: {},
        veValores: pode(sessao, "ver_valores_da_ficha"),
        acoes: acoes.value.livre,
        acoesComOProspect: acoes.value.comOProspect,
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
        titulo="Formulário de abertura"
        voltarHref={ROTA_FICHAS}
        etapa={<EtapaDaFichaContainer />}
        acaoDoTitulo={<LinkDoProspectContainer />}
        trilha={<TrilhaDaFichaContainer />}
        acoes={<AcoesDaFichaContainer />}
        passo={
          <>
            <PassoDaFichaContainer />
          </>
        }
        linhaDoTempo={<LinhaDoTempoDaFicha eventos={[]} />}
      />
    </FichaProviderContainer>
  );
}
