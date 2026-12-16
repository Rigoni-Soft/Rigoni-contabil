import { redirect } from "next/navigation";

import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { ProvidenciarPage } from "@/presentation/components/pages/providenciar.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarRotulosDeSetor,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ConclusaoDaFichaContainer } from "@/modules/fichas/presentation/view-models/ficha/conclusao-da-ficha.container";
import type { TipoDoAssistente } from "@/modules/fichas/presentation/view-models/ficha/ficha.presenter";
import { carregarFicha } from "@/modules/fichas/presentation/view-models/ficha/ficha.server";
import { ProvidenciarContainer } from "@/modules/fichas/presentation/view-models/providencias/providenciar.container";
import { opcoesDeSetor } from "@/modules/fichas/presentation/view-models/providencias/providencias.presenter";
import { carregarProvidenciasDaFicha } from "@/modules/fichas/presentation/view-models/providencias/providencias.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const [sessao, { id }] = await Promise.all([exigirSessao(), params]);
  if (!pode(sessao, "marcar_providencia")) redirect("/");

  const hrefDaFicha = `${ROTA_FICHAS}/${encodeURIComponent(id)}`;
  const [ficha, lidas] = await Promise.all([carregarFicha(id), carregarProvidenciasDaFicha(id)]);
  if (ficha.ok && !(ficha.value.estado === "confirmada" && ficha.value.verificada)) {
    redirect(hrefDaFicha);
  }

  const falha = (
    <FalhaDeCarga
      texto="Não foi possível carregar as providências."
      tentarNovamenteHref={`${hrefDaFicha}/providencias`}
    />
  );
  const tipo =
    ficha.ok && ficha.value.acoes.concluir ? (ficha.value.tipo as TipoDoAssistente) : undefined;
  const cnpj = ficha.ok ? ficha.value.passos.empresa?.cnpj : undefined;
  const providencias = lidas.ok
    ? {
        alvo: { fichaId: id },
        itens: lidas.value.providencias,
        setores: opcoesDeSetor(await carregarRotulosDeSetor()),
        voltarHref: ROTA_FICHAS,
        permanece: true,
      }
    : null;

  return (
    <ProvidenciarPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      voltarHref={ROTA_FICHAS}
      hrefDaFicha={hrefDaFicha}
      conteudo={
        ficha.ok && lidas.ok && providencias ? (
          tipo ? (
            <ConclusaoDaFichaContainer
              conclusao={{
                fichaId: id,
                tipo,
                cnpjDaFicha: typeof cnpj === "string" ? cnpj : undefined,
              }}
              providencias={providencias}
              faltamParaConcluir={lidas.value.pendentesParaConcluir}
            />
          ) : (
            <ProvidenciarContainer {...providencias} />
          )
        ) : (
          falha
        )
      }
    />
  );
}
