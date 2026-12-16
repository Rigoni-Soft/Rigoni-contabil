import { notFound, redirect } from "next/navigation";

import { DadosEmLista } from "@/presentation/components/molecules/dados-em-lista.component";
import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { LinhaDoTempoDaFicha } from "@/presentation/components/organisms/linha-do-tempo-da-ficha.component";
import { RevisaoDaAlteracao } from "@/presentation/components/organisms/revisao-da-alteracao.component";
import { FichaPage } from "@/presentation/components/pages/ficha.page";
import { FichasPage } from "@/presentation/components/pages/fichas.page";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarRotulosDeSetor,
  carregarSetoresDaNavegacao,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { ShellNavContainer } from "@/modules/atendimento/presentation/view-models/atendimento-central/shell-nav.container";
import {
  AcoesDaFichaContainer,
  EtapaDaFichaContainer,
} from "@/modules/fichas/presentation/view-models/ficha/acoes-da-ficha.container";
import { FichaProviderContainer } from "@/modules/fichas/presentation/view-models/ficha/ficha-provider.container";
import {
  dadosDoProspect,
  estaComOAdm,
  eventosDaFicha,
  motivoDaDevolucao,
  rotuloDoTipo,
  type TipoDoAssistente,
} from "@/modules/fichas/presentation/view-models/ficha/ficha.presenter";
import {
  carregarDiferencaDaAlteracao,
  carregarFicha,
  carregarLinkDaFicha,
} from "@/modules/fichas/presentation/view-models/ficha/ficha.server";
import { LinkDoProspectContainer } from "@/modules/fichas/presentation/view-models/ficha/link-do-prospect.container";
import { PassoDaFichaContainer } from "@/modules/fichas/presentation/view-models/ficha/passo-da-ficha.container";
import { TrilhaDaFichaContainer } from "@/modules/fichas/presentation/view-models/ficha/trilha-da-ficha.container";
import { ProvidenciasContainer } from "@/modules/fichas/presentation/view-models/providencias/providencias.container";
import { opcoesDeSetor } from "@/modules/fichas/presentation/view-models/providencias/providencias.presenter";
import { carregarProvidenciasDaFicha } from "@/modules/fichas/presentation/view-models/providencias/providencias.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { PAPEL_ADMIN } from "@/shared/kernel/papeis";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

async function secaoDeProvidencias(
  fichaId: string,
  estado: string,
  sessao: Parameters<typeof pode>[0],
) {
  if (["rascunho", "concluida", "cancelada"].includes(estado)) return undefined;
  const lidas = await carregarProvidenciasDaFicha(fichaId);
  if (!lidas.ok) {
    return (
      <FalhaDeCarga
        texto="Não foi possível carregar as providências."
        tentarNovamenteHref={`${ROTA_FICHAS}/${fichaId}`}
      />
    );
  }
  if (lidas.value.providencias.length === 0) return undefined;
  return (
    <ProvidenciasContainer
      alvo={{ fichaId }}
      itens={lidas.value.providencias}
      setores={opcoesDeSetor(await carregarRotulosDeSetor())}
      podeMarcar={pode(sessao, "marcar_providencia")}
      faltamParaConcluir={lidas.value.pendentesParaConcluir}
      apoio="As obrigatórias travam a conclusão. As outras seguem no cadastro do Cliente depois da conclusão."
    />
  );
}

function tipoDoAssistente(tipo: string): TipoDoAssistente {
  return tipo === "transferencia" || tipo === "alteracao" ? tipo : "abertura";
}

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
            texto="Não foi possível carregar o formulário. Tente novamente."
            tentarNovamenteHref={`${ROTA_FICHAS}/${id}`}
          />
        }
      />
    );
  }

  const link = ficha.value.acoes.gerenciarLink ? await carregarLinkDaFicha(id) : undefined;

  const comOAdm = estaComOAdm(ficha.value.estado, sessao);
  const providencias = await secaoDeProvidencias(id, ficha.value.estado, sessao);
  const diferenca =
    ficha.value.tipo === "alteracao" && ficha.value.clienteId && !comOAdm
      ? await carregarDiferencaDaAlteracao(id)
      : undefined;

  return (
    <FichaProviderContainer
      ficha={{
        id: ficha.value.id,
        tipo: tipoDoAssistente(ficha.value.tipo),
        estado: ficha.value.estado,
        passos: ficha.value.passos,
        veValores: pode(sessao, "ver_valores_da_ficha"),
        acoes: ficha.value.acoes,
        comOProspect: ficha.value.comOProspect,
        comOAdm,
        enviaAoAdm: sessao.papel === PAPEL_ADMIN,
        delegadoNome: ficha.value.delegado?.nome,
        motivo: motivoDaDevolucao(ficha.value.estado, ficha.value.linhaDoTempo),
      }}
    >
      <FichaPage
        header={header}
        nav={nav}
        titulo={`Formulário de ${rotuloDoTipo(ficha.value.tipo).toLowerCase()}`}
        voltarHref={ROTA_FICHAS}
        etapa={<EtapaDaFichaContainer />}
        acaoDoTitulo={<LinkDoProspectContainer inicial={link} />}
        trilha={<TrilhaDaFichaContainer />}
        acoes={<AcoesDaFichaContainer />}
        passo={
          <>
            {ficha.value.prospect && !comOAdm && (
              <DadosEmLista dados={dadosDoProspect(ficha.value.prospect)} />
            )}
            {diferenca && (
              <RevisaoDaAlteracao
                campos={diferenca.campos}
                conflito={diferenca.conflito}
                hrefDoCliente={`/clientes/${diferenca.clienteId}`}
              />
            )}
            <PassoDaFichaContainer />
          </>
        }
        providencias={providencias}
        linhaDoTempo={<LinhaDoTempoDaFicha eventos={eventosDaFicha(ficha.value.linhaDoTempo)} />}
      />
    </FichaProviderContainer>
  );
}
