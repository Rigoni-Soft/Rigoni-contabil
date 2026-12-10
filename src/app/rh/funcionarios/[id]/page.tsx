import { notFound, redirect } from "next/navigation";

import { DetalheDoFuncionarioRh } from "@/presentation/components/organisms/detalhe-do-funcionario-rh.component";
import { AcompanhamentoMensalPage } from "@/presentation/components/pages/acompanhamento-mensal.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { propsDoDetalhe } from "@/modules/rh/presentation/view-models/acompanhamento-funcionarios/acompanhamento-funcionarios.presenter";
import { carregarAcompanhamentoFuncionarios } from "@/modules/rh/presentation/view-models/acompanhamento-funcionarios/acompanhamento-funcionarios.server";
import { configuracoesDoRh } from "@/modules/rh/presentation/view-models/resumo-rh/resumo-rh.presenter";
import { podeVerAcompanhamentoDosFuncionariosRh } from "@/shared/kernel/papeis";
import { ROTA_RH, ROTA_RH_FUNCIONARIOS } from "@/shared/kernel/setores";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ mes?: string }> };

export default async function Page({ params, searchParams }: Props) {
  const [{ id }, { mes }] = await Promise.all([params, searchParams]);
  const sessao = await exigirSessao();
  if (!podeVerAcompanhamentoDosFuncionariosRh(sessao.papel, sessao.setor)) redirect("/");

  const [setores, dados] = await Promise.all([
    carregarSetoresDaNavegacao(),
    carregarAcompanhamentoFuncionarios(mes, id),
  ]);
  if (dados.ok && !dados.value.detalhe) notFound();
  const query = dados.ok ? `?mes=${dados.value.competencia}` : "";
  const rotaDoFuncionario = `${ROTA_RH_FUNCIONARIOS}/${encodeURIComponent(id)}`;

  return (
    <AcompanhamentoMensalPage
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
      titulo="Acompanhamento do funcionário"
      tituloDaFalha="Não foi possível carregar o acompanhamento do funcionário"
      voltarHref={ROTA_RH_FUNCIONARIOS}
      erro={dados.ok ? undefined : dados.error.message}
      tentarNovamenteHref={`${rotaDoFuncionario}${query}`}
      conteudo={
        dados.ok &&
        dados.value.detalhe && (
          <DetalheDoFuncionarioRh
            {...propsDoDetalhe(
              dados.value.detalhe,
              dados.value.competencia,
              `${rotaDoFuncionario}${query}`,
            )}
          />
        )
      }
    />
  );
}
