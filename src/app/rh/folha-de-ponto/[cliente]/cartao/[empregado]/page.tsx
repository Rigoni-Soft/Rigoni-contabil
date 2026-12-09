import { redirect } from "next/navigation";

import { AcompanhamentoMensalPage } from "@/presentation/components/pages/acompanhamento-mensal.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import { exigirSessao } from "@/presentation/view-models/shell/shell.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { CartaoDePontoContainer } from "@/modules/rh/presentation/view-models/folha-de-ponto/cartao-de-ponto.container";
import { hrefDaFolha } from "@/modules/rh/presentation/view-models/folha-de-ponto/folha-de-ponto.presenter";
import { carregarFolhaDePonto } from "@/modules/rh/presentation/view-models/folha-de-ponto/folha-de-ponto.server";
import { podeVerAcompanhamentoRh } from "@/shared/kernel/papeis";

type Props = {
  params: Promise<{ cliente: string; empregado: string }>;
  searchParams: Promise<{ mes?: string }>;
};

export const maxDuration = 60;

export default async function Page({ params, searchParams }: Props) {
  const sessao = await exigirSessao();
  if (!podeVerAcompanhamentoRh(sessao.papel, sessao.setor)) redirect("/");

  const { cliente: clienteId, empregado } = await params;
  const { mes } = await searchParams;
  const folha = await carregarFolhaDePonto({
    clienteId,
    competencia: mes,
    empregadoId: empregado,
  });
  const voltarHref = hrefDaFolha(clienteId, { empregado });

  return (
    <AcompanhamentoMensalPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      largura="ampla"
      titulo="Cartão de ponto"
      tituloDaFalha="Não foi possível carregar o cartão de ponto"
      voltarHref={voltarHref}
      erro={folha.ok ? undefined : folha.error.message}
      tentarNovamenteHref={voltarHref}
      conteudo={
        folha.ok && (
          <CartaoDePontoContainer
            key={`${empregado}|${folha.value.competencia}`}
            folha={folha.value}
          />
        )
      }
    />
  );
}
