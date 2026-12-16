import { redirect } from "next/navigation";

import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { ProvidenciarPage } from "@/presentation/components/pages/providenciar.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarRotulosDeSetor,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ConclusaoDaFichaContainer } from "@/modules/fichas/presentation/view-models/ficha/conclusao-da-ficha.container";
import { carregarFicha } from "@/modules/fichas/presentation/view-models/ficha/ficha.server";
import { ProvidenciarContainer } from "@/modules/fichas/presentation/view-models/providencias/providenciar.container";
import { opcoesDeSetor } from "@/modules/fichas/presentation/view-models/providencias/providencias.presenter";
import { carregarProvidenciasDaFicha } from "@/modules/fichas/presentation/view-models/providencias/providencias.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

const TIPOS_QUE_CONCLUEM = ["abertura", "transferencia", "alteracao"] as const;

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
  const tipo = TIPOS_QUE_CONCLUEM.find((valor) => ficha.ok && valor === ficha.value.tipo);
  const cnpj = ficha.ok ? ficha.value.passos.empresa?.cnpj : undefined;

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
        ficha.ok && lidas.ok ? (
          <Pilha espaco={6}>
            {lidas.value.providencias.length > 0 && (
              <ProvidenciarContainer
                alvo={{ fichaId: id }}
                itens={lidas.value.providencias}
                setores={opcoesDeSetor(await carregarRotulosDeSetor())}
                voltarHref={ROTA_FICHAS}
                permanece
                faltamParaConcluir={lidas.value.pendentesParaConcluir}
              />
            )}
            {tipo && (
              <ConclusaoDaFichaContainer
                fichaId={id}
                tipo={tipo}
                cnpjDaFicha={typeof cnpj === "string" ? cnpj : undefined}
              />
            )}
          </Pilha>
        ) : (
          falha
        )
      }
    />
  );
}
