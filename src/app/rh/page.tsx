import { redirect } from "next/navigation";

import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { ComparativosRh } from "@/presentation/components/organisms/comparativos-rh.component";
import { ResumoDoSetor } from "@/presentation/components/organisms/resumo-do-setor.component";
import { ResumoDoSetorPage } from "@/presentation/components/pages/resumo-do-setor.page";
import { ERRO_CARREGAR_RESUMO_SETOR } from "@/presentation/lib/erro-resumo-setor";
import { juntarResumoRh } from "@/presentation/lib/juntar-resumo-rh";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { BuscarClienteContainer } from "@/modules/clientes/presentation/view-models/buscar-cliente/buscar-cliente.container";
import { cartaoSemResponsavel } from "@/modules/clientes/presentation/view-models/carteira-sem-responsavel/carteira-sem-responsavel.presenter";
import { carregarContagemSemResponsavel } from "@/modules/clientes/presentation/view-models/carteira-sem-responsavel/carteira-sem-responsavel.server";
import { carregarResumoSetorRh } from "@/modules/clientes/presentation/view-models/resumo-setor-rh/resumo-setor-rh.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { carregarAcompanhamentoMensal } from "@/modules/rh/presentation/view-models/acompanhamento-mensal/acompanhamento-mensal.server";
import {
  cardsDoAcompanhamento,
  configuracoesDoRh,
  fatiasDoAcompanhamento,
} from "@/modules/rh/presentation/view-models/resumo-rh/resumo-rh.presenter";
import { podeVerDashboardDoSetor } from "@/shared/kernel/papeis";
import { ROTA_RH, ROTA_RH_FOLHA_DE_PONTO, SETOR_RH } from "@/shared/kernel/setores";

export default async function Page() {
  const sessao = await exigirSessao();

  if (!podeVerDashboardDoSetor(sessao.papel, sessao.setor, SETOR_RH)) redirect("/");

  const [setores, base, mensal, semResponsavel] = await Promise.all([
    carregarSetoresDaNavegacao(),
    carregarResumoSetorRh(),
    carregarAcompanhamentoMensal(),
    carregarContagemSemResponsavel(sessao, SETOR_RH),
  ]);
  const resumo = base.ok
    ? {
        ok: true as const,
        value: juntarResumoRh(
          juntarResumoRh(
            base.value,
            semResponsavel?.ok
              ? cartaoSemResponsavel(semResponsavel.value, base.value.totalClientes)
              : undefined,
          ),
          mensal.ok ? cardsDoAcompanhamento(mensal.value) : undefined,
        ),
      }
    : { ok: false as const };

  return (
    <ResumoDoSetorPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      nav={
        <ShellNavContainer
          setores={setores}
          rotaAtual={ROTA_RH}
          configuracoes={configuracoesDoRh(sessao.papel, sessao.setor)}
        />
      }
      erro={resumo.ok ? undefined : ERRO_CARREGAR_RESUMO_SETOR}
      tentarNovamenteHref={ROTA_RH}
      resumo={
        resumo.ok && (
          <ResumoDoSetor
            cards={resumo.value.cards}
            grupos={resumo.value.grupos}
            hrefBase={`${ROTA_RH}/resumo`}
            totalClientes={resumo.value.totalClientes}
            busca={
              <BuscarClienteContainer
                papel={sessao.papel}
                setor={sessao.setor}
                setorEhRecepcao={sessao.setorEhRecepcao}
              />
            }
          />
        )
      }
      acoes={
        <>
          <LinkDeAcao href={ROTA_RH_FOLHA_DE_PONTO} className="self-start">
            Folha de ponto
          </LinkDeAcao>
          {semResponsavel?.ok === false && (
            <Texto variante="alerta" role="alert">
              Não foi possível contar os Clientes sem responsável. Recarregue a página.
            </Texto>
          )}
          {!mensal.ok && (
            <Texto variante="alerta" role="alert">
              Não foi possível carregar o acompanhamento. Recarregue a página.
            </Texto>
          )}
        </>
      }
      comparativos={
        resumo.ok &&
        mensal.ok && (
          <ComparativosRh
            acompanhamento={fatiasDoAcompanhamento(mensal.value)}
            parcelamento={resumo.value.comparativos.parcelamento}
            responsaveis={resumo.value.comparativos.responsaveis}
            totalClientes={resumo.value.totalClientes}
          />
        )
      }
    />
  );
}
