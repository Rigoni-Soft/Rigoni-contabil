import { notFound, redirect } from "next/navigation";

import { ResumoSetorLista } from "@/presentation/components/organisms/resumo-setor-lista.component";
import { ResumoSetorListaPage } from "@/presentation/components/pages/resumo-setor-lista.page";
import { ERRO_CARREGAR_RESUMO_SETOR } from "@/presentation/lib/erro-resumo-setor";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import { exigirSessao } from "@/presentation/view-models/shell/shell.server";
import {
  BUCKET_SEM_RESPONSAVEL,
  linhasSemResponsavel,
} from "@/modules/clientes/presentation/view-models/carteira-sem-responsavel/carteira-sem-responsavel.presenter";
import { carregarPaginaSemResponsavel } from "@/modules/clientes/presentation/view-models/carteira-sem-responsavel/carteira-sem-responsavel.server";
import { carregarResumoSetorSn } from "@/modules/clientes/presentation/view-models/resumo-setor-sn/resumo-setor-sn.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { podeVerDashboardDoSetor } from "@/shared/kernel/papeis";
import { SEM_RESPONSAVEL_LABEL } from "@/shared/kernel/responsavel";
import { ROTA_SN, SETOR_SN } from "@/shared/kernel/setores";

type Props = {
  params: Promise<{ bucket: string }>;
  searchParams: Promise<{ pagina?: string }>;
};

async function listaSemResponsavel(
  sessao: Awaited<ReturnType<typeof exigirSessao>>,
  pagina: number,
) {
  const carga = await carregarPaginaSemResponsavel(sessao, SETOR_SN, pagina);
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
      voltarHref={ROTA_SN}
      erro={carga.ok ? undefined : ERRO_CARREGAR_RESUMO_SETOR}
      tentarNovamenteHref={`/clientes/resumo/${BUCKET_SEM_RESPONSAVEL}`}
      lista={
        carga.ok && (
          <ResumoSetorLista
            clientes={linhasSemResponsavel(carga.value.linhas)}
            bucket={BUCKET_SEM_RESPONSAVEL}
            vazio="Nenhum Cliente sem responsável."
            rotaBase="/clientes/resumo"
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

  if (!podeVerDashboardDoSetor(sessao.papel, sessao.setor, SETOR_SN)) redirect("/");
  if (bucket === BUCKET_SEM_RESPONSAVEL) {
    return listaSemResponsavel(sessao, Number((await searchParams).pagina ?? 1));
  }

  const resumo = await carregarResumoSetorSn();
  const header = (
    <CabecalhoDoShellContainer
      sessao={sessao}
      sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
    />
  );
  if (!resumo.ok) {
    return (
      <ResumoSetorListaPage
        header={header}
        titulo="Não foi possível carregar o resumo do setor"
        voltarHref={ROTA_SN}
        erro={ERRO_CARREGAR_RESUMO_SETOR}
        tentarNovamenteHref={`/clientes/resumo/${encodeURIComponent(bucket)}`}
      />
    );
  }

  const card = resumo.value.cards.find((cartao) => cartao.id === bucket);
  if (!card) notFound();

  return (
    <ResumoSetorListaPage
      header={header}
      titulo={card.titulo}
      voltarHref={ROTA_SN}
      descricao={card.descricao}
      lista={
        <ResumoSetorLista
          clientes={card.clientes}
          bucket={bucket}
          vazio={card.mensagemVazia}
          rotaBase="/clientes/resumo"
        />
      }
    />
  );
}
