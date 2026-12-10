import { notFound, redirect } from "next/navigation";

import { ResumoSetorLista } from "@/presentation/components/organisms/resumo-setor-lista.component";
import { ResumoSetorListaPage } from "@/presentation/components/pages/resumo-setor-lista.page";
import { ERRO_CARREGAR_RESUMO_SETOR } from "@/presentation/lib/erro-resumo-setor";
import { juntarResumoRh } from "@/presentation/lib/juntar-resumo-rh";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import { exigirSessao } from "@/presentation/view-models/shell/shell.server";
import {
  BUCKET_SEM_RESPONSAVEL,
  linhasSemResponsavel,
} from "@/modules/clientes/presentation/view-models/carteira-sem-responsavel/carteira-sem-responsavel.presenter";
import { carregarPaginaSemResponsavel } from "@/modules/clientes/presentation/view-models/carteira-sem-responsavel/carteira-sem-responsavel.server";
import { carregarResumoSetorRh } from "@/modules/clientes/presentation/view-models/resumo-setor-rh/resumo-setor-rh.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { carregarAcompanhamentoMensal } from "@/modules/rh/presentation/view-models/acompanhamento-mensal/acompanhamento-mensal.server";
import { cardsDoAcompanhamento } from "@/modules/rh/presentation/view-models/resumo-rh/resumo-rh.presenter";
import { podeVerDashboardDoSetor } from "@/shared/kernel/papeis";
import { SEM_RESPONSAVEL_LABEL } from "@/shared/kernel/responsavel";
import { ROTA_RH, SETOR_RH } from "@/shared/kernel/setores";

type Props = {
  params: Promise<{ bucket: string }>;
  searchParams: Promise<{ pagina?: string }>;
};

async function listaSemResponsavel(
  sessao: Awaited<ReturnType<typeof exigirSessao>>,
  pagina: number,
) {
  const carga = await carregarPaginaSemResponsavel(sessao, SETOR_RH, pagina);
  if (!carga) notFound();

  return (
    <ResumoSetorListaPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      titulo={SEM_RESPONSAVEL_LABEL}
      voltarHref={ROTA_RH}
      erro={carga.ok ? undefined : ERRO_CARREGAR_RESUMO_SETOR}
      tentarNovamenteHref={`${ROTA_RH}/resumo/${BUCKET_SEM_RESPONSAVEL}`}
      lista={
        carga.ok && (
          <ResumoSetorLista
            clientes={linhasSemResponsavel(carga.value.linhas)}
            bucket={BUCKET_SEM_RESPONSAVEL}
            vazio="Nenhum Cliente sem responsável."
            rotaBase={`${ROTA_RH}/resumo`}
            paginacao={carga.value}
          />
        )
      }
    />
  );
}

export default async function Page({ params, searchParams }: Props) {
  const { bucket } = await params;
  const sessao = await exigirSessao();

  if (!podeVerDashboardDoSetor(sessao.papel, sessao.setor, SETOR_RH)) redirect("/");
  if (bucket === BUCKET_SEM_RESPONSAVEL) {
    return listaSemResponsavel(sessao, Number((await searchParams).pagina ?? 1));
  }

  const [base, mensal] = await Promise.all([
    carregarResumoSetorRh(),
    carregarAcompanhamentoMensal(),
  ]);
  const resumo = base.ok
    ? {
        ok: true as const,
        value: juntarResumoRh(
          base.value,
          mensal.ok ? cardsDoAcompanhamento(mensal.value) : undefined,
        ),
      }
    : { ok: false as const };
  const header = (
    <CabecalhoDoShellContainer
      sessao={sessao}
      sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
    />
  );
  const card = resumo.ok ? resumo.value.cards.find((cartao) => cartao.id === bucket) : undefined;
  const acompanhamentoFalhou = !mensal.ok;
  if (!resumo.ok || (!card && acompanhamentoFalhou)) {
    return (
      <ResumoSetorListaPage
        header={header}
        titulo="Não foi possível carregar o resumo do setor"
        voltarHref={ROTA_RH}
        erro={ERRO_CARREGAR_RESUMO_SETOR}
        tentarNovamenteHref={`${ROTA_RH}/resumo/${encodeURIComponent(bucket)}`}
      />
    );
  }

  if (!card) notFound();

  return (
    <ResumoSetorListaPage
      header={header}
      titulo={card.titulo}
      voltarHref={ROTA_RH}
      lista={
        <ResumoSetorLista
          clientes={card.clientes}
          bucket={bucket}
          vazio={card.mensagemVazia}
          rotaBase={`${ROTA_RH}/resumo`}
        />
      }
    />
  );
}
