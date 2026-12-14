import { redirect } from "next/navigation";

import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { AcaoDeNovaFicha } from "@/presentation/components/molecules/acao-de-nova-ficha.component";
import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { FilasDeFichas } from "@/presentation/components/organisms/filas-de-fichas.component";
import { FichasPage } from "@/presentation/components/pages/fichas.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import { ListaDeFichasContainer } from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.container";
import {
  cardsDasFilas,
  filasDoAtor,
} from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.presenter";
import {
  carregarFichas,
  carregarFila,
} from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ fila?: string | string[] }>;
}) {
  const sessao = await exigirSessao();
  if (!pode(sessao, "ver_ficha")) redirect("/");

  const filas = filasDoAtor(sessao);
  const [{ fila }, navegacao, ...porFila] = await Promise.all([
    searchParams,
    carregarSetoresDaNavegacao(),
    ...filas.map(({ estados }) => carregarFila(estados)),
  ]);
  const escolhida = filas.findIndex(({ id }) => id === fila);
  const fichas = escolhida >= 0 ? porFila[escolhida]! : await carregarFichas();
  const falhou = !fichas.ok || porFila.some((resultado) => !resultado.ok);

  return (
    <FichasPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      nav={<ShellNavContainer setores={navegacao} />}
      acao={pode(sessao, "criar_ficha_de_abertura") ? <AcaoDeNovaFicha /> : null}
      conteudo={
        !falhou && fichas.ok ? (
          <Pilha espaco={6}>
            <FilasDeFichas
              filas={cardsDasFilas(
                filas,
                porFila.map((resultado) => (resultado.ok ? resultado.value : [])),
                filas[escolhida]?.id,
              )}
              hrefDeTodas={escolhida >= 0 ? ROTA_FICHAS : undefined}
            />
            <ListaDeFichasContainer
              key={filas[escolhida]?.id ?? "todas"}
              iniciais={fichas.value}
              estadosDaFila={filas[escolhida]?.estados}
            />
          </Pilha>
        ) : (
          <FalhaDeCarga
            texto="Não foi possível carregar os Formulários. Tente novamente."
            tentarNovamenteHref={ROTA_FICHAS}
          />
        )
      }
    />
  );
}
