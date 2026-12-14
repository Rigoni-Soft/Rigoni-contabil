import { notFound, redirect } from "next/navigation";

import { DadosEmLista } from "@/presentation/components/molecules/dados-em-lista.component";
import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { LinhaDoTempoDaFicha } from "@/presentation/components/organisms/linha-do-tempo-da-ficha.component";
import { FichaPage } from "@/presentation/components/pages/ficha.page";
import { FichasPage } from "@/presentation/components/pages/fichas.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { AcoesDaFichaContainer } from "@/modules/fichas/presentation/view-models/ficha/acoes-da-ficha.container";
import { ConclusaoDaFichaContainer } from "@/modules/fichas/presentation/view-models/ficha/conclusao-da-ficha.container";
import { FichaProviderContainer } from "@/modules/fichas/presentation/view-models/ficha/ficha-provider.container";
import {
  eventosDaFicha,
  motivoDaDevolucao,
  rotuloDoTipo,
} from "@/modules/fichas/presentation/view-models/ficha/ficha.presenter";
import {
  carregarFicha,
  carregarLinkDaFicha,
} from "@/modules/fichas/presentation/view-models/ficha/ficha.server";
import { LinkDoProspectContainer } from "@/modules/fichas/presentation/view-models/ficha/link-do-prospect.container";
import { PassoDaFichaContainer } from "@/modules/fichas/presentation/view-models/ficha/passo-da-ficha.container";
import { TrilhaDaFichaContainer } from "@/modules/fichas/presentation/view-models/ficha/trilha-da-ficha.container";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const sessao = await exigirSessao();
  if (!pode(sessao, "ver_ficha")) redirect("/");

  const [{ id }, navegacao] = await Promise.all([params, carregarSetoresDaNavegacao()]);
  if (!UUID.test(id)) notFound();
  const ficha = await carregarFicha(id);
  if (!ficha.ok && ficha.error.code === "NOT_FOUND") notFound();

  const header = (
    <CabecalhoDoShellContainer
      sessao={sessao}
      sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
    />
  );
  const nav = <ShellNavContainer setores={navegacao} />;
  if (!ficha.ok) {
    return (
      <FichasPage
        header={header}
        nav={nav}
        acao={null}
        conteudo={
          <FalhaDeCarga
            texto="Não foi possível carregar a Ficha. Tente novamente."
            tentarNovamenteHref={`${ROTA_FICHAS}/${id}`}
          />
        }
      />
    );
  }

  const link = ficha.value.acoes.gerenciarLink ? await carregarLinkDaFicha(id) : undefined;

  return (
    <FichaProviderContainer
      ficha={{
        id: ficha.value.id,
        estado: ficha.value.estado,
        passos: ficha.value.passos,
        veValores: pode(sessao, "ver_valores_da_ficha"),
        acoes: ficha.value.acoes,
        comOProspect: ficha.value.comOProspect,
        delegadoNome: ficha.value.delegado?.nome,
        motivo: motivoDaDevolucao(ficha.value.estado, ficha.value.linhaDoTempo),
      }}
    >
      <FichaPage
        header={header}
        nav={nav}
        titulo={`Ficha de ${rotuloDoTipo(ficha.value.tipo).toLowerCase()}`}
        voltarHref={ROTA_FICHAS}
        trilha={<TrilhaDaFichaContainer />}
        acoes={<AcoesDaFichaContainer />}
        passo={
          <>
            {ficha.value.prospect && (
              <DadosEmLista
                dados={[
                  { rotulo: "Preenchida pelo prospect", valor: ficha.value.prospect.nome },
                  { rotulo: "Contato", valor: ficha.value.prospect.contato },
                ]}
              />
            )}
            <PassoDaFichaContainer />
            <LinkDoProspectContainer inicial={link} />
            <ConclusaoDaFichaContainer />
          </>
        }
        linhaDoTempo={<LinhaDoTempoDaFicha eventos={eventosDaFicha(ficha.value.linhaDoTempo)} />}
      />
    </FichaProviderContainer>
  );
}
