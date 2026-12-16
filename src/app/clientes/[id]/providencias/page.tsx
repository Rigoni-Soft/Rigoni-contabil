import { redirect } from "next/navigation";

import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { ProvidenciarPage } from "@/presentation/components/pages/providenciar.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarRotulosDeSetor,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ProvidenciarContainer } from "@/modules/fichas/presentation/view-models/providencias/providenciar.container";
import { opcoesDeSetor } from "@/modules/fichas/presentation/view-models/providencias/providencias.presenter";
import { carregarProvidenciasDoCliente } from "@/modules/fichas/presentation/view-models/providencias/providencias.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { pode } from "@/shared/kernel/acesso-ao-cliente";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const [sessao, { id }] = await Promise.all([exigirSessao(), params]);
  if (!pode(sessao, "marcar_providencia")) redirect("/");

  const voltarHref = `/clientes/${encodeURIComponent(id)}`;
  const lidas = await carregarProvidenciasDoCliente(id);
  if (lidas.ok && lidas.value.length === 0) redirect(voltarHref);

  return (
    <ProvidenciarPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      voltarHref={voltarHref}
      conteudo={
        lidas.ok ? (
          <ProvidenciarContainer
            alvo={{ clienteId: id }}
            itens={lidas.value}
            setores={opcoesDeSetor(await carregarRotulosDeSetor())}
            voltarHref={voltarHref}
          />
        ) : (
          <FalhaDeCarga
            texto="Não foi possível carregar as providências."
            tentarNovamenteHref={`${voltarHref}/providencias`}
          />
        )
      }
    />
  );
}
