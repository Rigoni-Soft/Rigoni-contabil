import { redirect } from "next/navigation";

import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { CampoResponsavel } from "@/presentation/components/molecules/campo-responsavel.component";
import { CartaoDaTela } from "@/presentation/components/molecules/cartao-da-tela.component";
import { DadosEmLista } from "@/presentation/components/molecules/dados-em-lista.component";
import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { OrigemDoCliente } from "@/presentation/components/molecules/origem-do-cliente.component";
import { CartaoDosDadosDoCliente } from "@/presentation/components/organisms/cartao-dos-dados-do-cliente.component";
import { FaixasSemResponsavel } from "@/presentation/components/organisms/faixas-sem-responsavel.component";
import { ProvidenciasDaFicha } from "@/presentation/components/organisms/providencias-da-ficha.component";
import { EditarCadastroOperacionalPage } from "@/presentation/components/pages/editar-cadastro-operacional.page";
import { formatarCnpj } from "@/presentation/lib/cnpj-mask";
import { CabecalhoDoShellContainer } from "@/presentation/view-models/shell/cabecalho-do-shell.container";
import {
  carregarRotulosDeSetor,
  exigirSessao,
} from "@/presentation/view-models/shell/shell.server";
import { AnexarAlteracaoContratualContainer } from "@/modules/clientes/presentation/view-models/anexar-alteracao-contratual/anexar-alteracao-contratual.container";
import {
  abaDaUrl,
  ABAS_DO_ADMIN,
  composicaoDoCadastro,
  secoesDaAba,
  type AbaDoAdmin,
} from "@/modules/clientes/presentation/view-models/cadastro-do-cliente/composicao-do-cadastro.presenter";
import { carregarSetoresSemResponsavel } from "@/modules/clientes/presentation/view-models/carteira-sem-responsavel/carteira-sem-responsavel.server";
import { EditarCadastroOperacionalContainer } from "@/modules/clientes/presentation/view-models/editar-cadastro-operacional/editar-cadastro-operacional.container";
import {
  carregarCadastroRhCliente,
  carregarClienteParaPagina,
} from "@/modules/clientes/presentation/view-models/editar-cadastro-operacional/editar-cadastro-operacional.server";
import { EditarCadastroRhContainer } from "@/modules/clientes/presentation/view-models/editar-cadastro-rh/editar-cadastro-rh.container";
import { ObservacoesDoRhContainer } from "@/modules/clientes/presentation/view-models/editar-cadastro-rh/observacoes-do-rh.container";
import { ContatosDoAdmContainer } from "@/modules/clientes/presentation/view-models/editar-dados-do-cliente/contatos-do-adm.container";
import { DadosDoClienteContainer } from "@/modules/clientes/presentation/view-models/editar-dados-do-cliente/dados-do-cliente.container";
import { carregarDadosDoCliente } from "@/modules/clientes/presentation/view-models/editar-dados-do-cliente/dados-do-cliente.server";
import {
  carregarFimDaResponsabilidade,
  carregarOrigemDoCliente,
} from "@/modules/clientes/presentation/view-models/origem-do-cliente/origem-do-cliente.server";
import { ResponsavelDoSetorContainer } from "@/modules/clientes/presentation/view-models/responsavel-do-setor/responsavel-do-setor.container";
import { ondeAtribuirResponsavel } from "@/modules/clientes/presentation/view-models/responsavel-do-setor/responsavel-do-setor.presenter";
import { carregarResponsavelDoSetor } from "@/modules/clientes/presentation/view-models/responsavel-do-setor/responsavel-do-setor.server";
import { DocumentoContratualDoClienteContainer } from "@/modules/clientes/presentation/view-models/visualizar-documento-contratual/documento-contratual-do-cliente.container";
import { alteracaoEmFocoDaUrl } from "@/modules/clientes/presentation/view-models/visualizar-documento-contratual/documentos-contratuais.presenter";
import { carregarDocumentosContratuais } from "@/modules/clientes/presentation/view-models/visualizar-documento-contratual/visualizar-documento-contratual.server";
import { AbrirAlteracaoContainer } from "@/modules/fichas/presentation/view-models/abrir-alteracao/abrir-alteracao.container";
import { BaixaDoClienteContainer } from "@/modules/fichas/presentation/view-models/baixa-do-cliente/baixa-do-cliente.container";
import { baixaParaATela } from "@/modules/fichas/presentation/view-models/baixa-do-cliente/baixa-do-cliente.presenter";
import { DocumentosDoClienteContainer } from "@/modules/fichas/presentation/view-models/documentos-do-cliente/documentos-do-cliente.container";
import { carregarDocumentosDoCliente } from "@/modules/fichas/presentation/view-models/documentos-do-cliente/documentos-do-cliente.server";
import { gruposDeProvidencias } from "@/modules/fichas/presentation/view-models/providencias/providencias.presenter";
import { carregarProvidenciasDoCliente } from "@/modules/fichas/presentation/view-models/providencias/providencias.server";
import { SinoNotificacoesContainer } from "@/modules/notificacoes/presentation/view-models/sino/sino-notificacoes.container";
import { AcompanhamentoDoClienteContainer } from "@/modules/rh/presentation/view-models/acompanhamento-mensal/acompanhamento-do-cliente.container";
import { servicosDoCliente } from "@/modules/rh/presentation/view-models/acompanhamento-mensal/acompanhamento-mensal.presenter";
import { carregarAcompanhamentoMensal } from "@/modules/rh/presentation/view-models/acompanhamento-mensal/acompanhamento-mensal.server";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { hrefSeguro } from "@/shared/kernel/href-seguro";
import { hojeIso } from "@/shared/kernel/mes-atual";
import {
  PAPEL_ADMIN,
  podeAtribuirResponsavel,
  podeVerAcompanhamentoRh,
} from "@/shared/kernel/papeis";
import { REGIME_LABEL } from "@/shared/kernel/regimes";
import { rotuloDoSetor } from "@/shared/kernel/setores";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    voltarPara?: string;
    alteracao?: string | string[];
    aba?: string | string[];
  }>;
};

type CargaDoCliente = Awaited<ReturnType<typeof carregarClienteParaPagina>>;

function montarFormulario(
  { rh, operacional, documentos }: CargaDoCliente,
  sessao: { papel: string; setor: string; setorEhRecepcao: boolean },
  opcoes: {
    readOnly: boolean;
    atribuiNoCadastro: boolean;
    dadosDoCliente?: React.ComponentProps<
      typeof EditarCadastroOperacionalContainer
    >["dadosDoCliente"];
    identificacao?: React.ReactNode;
    voltarPara?: string;
    alteracao?: string | string[];
    podeAnexar: boolean;
    responsavelRh?: React.ReactNode;
    acompanhamentoRh?: React.ReactNode;
  },
) {
  if (rh?.ok && rh.value) {
    return (
      <EditarCadastroRhContainer
        dados={rh.value}
        ator={{ papel: sessao.papel, setor: sessao.setor }}
        readOnly={opcoes.readOnly}
        voltarHref={hrefSeguro(opcoes.voltarPara)}
        documentosContratuais={documentos?.ok ? documentos.value : undefined}
        responsavel={opcoes.responsavelRh}
        acompanhamento={opcoes.acompanhamentoRh}
      />
    );
  }
  if (!operacional?.ok || !operacional.value) return undefined;
  return (
    <EditarCadastroOperacionalContainer
      dados={operacional.value}
      ator={{ papel: sessao.papel, setor: sessao.setor }}
      readOnly={opcoes.readOnly}
      documentosContratuais={documentos?.ok ? documentos.value : undefined}
      podeAnexar={opcoes.podeAnexar}
      dadosDoCliente={opcoes.dadosDoCliente}
      identificacao={opcoes.identificacao}
      alteracaoEmFoco={alteracaoEmFocoDaUrl(opcoes.alteracao)}
      podeAtribuirResponsavel={
        opcoes.atribuiNoCadastro &&
        podeAtribuirResponsavel(sessao.papel, sessao.setor, sessao.setorEhRecepcao)
      }
      aoSalvar={{ tipo: "voltar", href: hrefSeguro(opcoes.voltarPara) }}
    />
  );
}

async function acompanhamentoRhDoCliente(
  clienteId: string,
  sessao: { papel: string; setor: string; setorEhRecepcao: boolean },
) {
  if (!podeVerAcompanhamentoRh(sessao.papel, sessao.setor)) return undefined;
  const acompanhamento = await carregarAcompanhamentoMensal(undefined);
  if (!acompanhamento.ok) return undefined;
  const { servicos, aviso } = servicosDoCliente(acompanhamento.value, clienteId);

  return (
    <AcompanhamentoDoClienteContainer
      clienteId={clienteId}
      competencia={acompanhamento.value.competencia}
      servicos={servicos}
      aviso={aviso}
    />
  );
}

type Sessao = Awaited<ReturnType<typeof exigirSessao>>;

async function acaoDeAlteracao(clienteId: string, sessao: Sessao) {
  if (!pode(sessao, "criar_ficha_de_alteracao")) return undefined;
  const origem = pode(sessao, "criar_ficha_de_baixa")
    ? await carregarFimDaResponsabilidade(clienteId)
    : null;
  const baixa = origem && baixaParaATela(origem.fim, hojeIso());
  return (
    <Pilha espaco={4}>
      <AbrirAlteracaoContainer clienteId={clienteId} />
      {baixa && (
        <BaixaDoClienteContainer
          clienteId={clienteId}
          situacao={baixa.situacao}
          dataDeFim={baixa.dataDeFim}
        />
      )}
    </Pilha>
  );
}

function falhaDaSecao(clienteId: string, oQueFalhou: string, voltarPara?: string) {
  return (
    <FalhaDeCarga
      texto={`Não foi possível carregar ${oQueFalhou}.`}
      tentarNovamenteHref={hrefDaPagina(clienteId, voltarPara)}
    />
  );
}

async function documentosDoCliente(clienteId: string, sessao: Sessao, voltarPara?: string) {
  const carga = await carregarDocumentosDoCliente(clienteId, sessao);
  if (!carga) return falhaDaSecao(clienteId, "os documentos", voltarPara);
  if (carga.documentos.length === 0 && carga.anexaveis.length === 0) return undefined;
  return <DocumentosDoClienteContainer clienteId={clienteId} {...carga} />;
}

async function origemDoCliente(clienteId: string, voltarPara?: string) {
  const { falhou, linhas } = await carregarOrigemDoCliente(clienteId);
  if (falhou) return falhaDaSecao(clienteId, "a origem do Cliente", voltarPara);
  return linhas ? <OrigemDoCliente linhas={linhas} /> : undefined;
}

async function providenciasDoCliente(clienteId: string, sessao: Sessao, voltarPara?: string) {
  if (!pode(sessao, "marcar_providencia")) return undefined;
  const lidas = await carregarProvidenciasDoCliente(clienteId);
  if (!lidas.ok) return falhaDaSecao(clienteId, "as providências", voltarPara);
  if (lidas.value.length === 0) return undefined;
  return (
    <ProvidenciasDaFicha
      hrefDeProvidenciar={`/clientes/${encodeURIComponent(clienteId)}/providencias`}
      grupos={gruposDeProvidencias(lidas.value, await carregarRotulosDeSetor())}
      apoio="Providências que ficaram para depois da conclusão da abertura."
    />
  );
}

async function secoesDaFicha(clienteId: string, sessao: Sessao, voltarPara?: string) {
  const [origem, documentos, providencias, alteracao] = await Promise.all([
    origemDoCliente(clienteId, voltarPara),
    documentosDoCliente(clienteId, sessao, voltarPara),
    providenciasDoCliente(clienteId, sessao, voltarPara),
    acaoDeAlteracao(clienteId, sessao),
  ]);
  return { origem, acaoDeAlteracao: alteracao, documentos, providencias };
}

function hrefDaPagina(id: string, voltarPara?: string, aba?: AbaDoAdmin) {
  const consulta = new URLSearchParams();
  if (voltarPara) consulta.set("voltarPara", voltarPara);
  if (aba) consulta.set("aba", aba);
  const texto = consulta.toString();
  return `/clientes/${encodeURIComponent(id)}${texto ? `?${texto}` : ""}`;
}

function secaoDosDadosDoCliente(
  carga: Awaited<ReturnType<typeof carregarDadosDoCliente>>,
  tentarNovamenteHref: string,
  oQueFalhou = "os dados do Cliente",
) {
  if (carga.ok && carga.value) {
    return <DadosDoClienteContainer key={carga.value.id} dados={carga.value} somenteLeitura />;
  }
  return (
    <FalhaDeCarga
      texto={`Não foi possível carregar ${oQueFalhou}.`}
      tentarNovamenteHref={tentarNovamenteHref}
    />
  );
}

async function cadastroDoAdm(
  id: string,
  sessao: Sessao,
  podeAnexar: boolean,
  voltarPara?: string,
  alteracao?: string | string[],
) {
  const [dados, documentos] = await Promise.all([
    carregarDadosDoCliente(id),
    carregarDocumentosContratuais(id),
  ]);
  if (dados.ok && !dados.value) redirect("/");
  const iniciais = documentos.ok ? documentos.value : undefined;
  const secoes = await secoesDaFicha(id, sessao, voltarPara);

  return (
    <EditarCadastroOperacionalPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      titulo={tituloDaPagina(false)}
      voltarHref={hrefSeguro(voltarPara)}
      alteracoesContratuais={
        podeAnexar ? (
          <AnexarAlteracaoContratualContainer clienteId={id} documentosIniciais={iniciais} />
        ) : undefined
      }
      {...secoes}
      formulario={
        <CartaoDosDadosDoCliente>
          {secaoDosDadosDoCliente(
            dados,
            hrefDaPagina(id, voltarPara),
            "os dados e os contatos do Cliente",
          )}
          <DocumentoContratualDoClienteContainer
            clienteId={id}
            documentosIniciais={iniciais}
            podeAnexar={podeAnexar}
            alteracaoEmFoco={alteracaoEmFocoDaUrl(alteracao)}
          />
          {dados.ok && dados.value && (
            <ContatosDoAdmContainer clienteId={id} contatos={dados.value.contatos} />
          )}
        </CartaoDosDadosDoCliente>
      }
    />
  );
}

async function faixasSemResponsavel(sessao: Sessao, clienteId: string) {
  const [setores, rotulos] = await Promise.all([
    carregarSetoresSemResponsavel(sessao, clienteId),
    carregarRotulosDeSetor(),
  ]);
  if (!setores?.ok || setores.value.length === 0) return undefined;
  return <FaixasSemResponsavel setores={setores.value.map((s) => rotuloDoSetor(rotulos, s))} />;
}

function tituloDaPagina(readOnly: boolean) {
  return readOnly ? "Visualizar cadastro operacional" : "Editar cadastro operacional";
}

async function clienteDoSocietario(
  id: string,
  sessao: Sessao,
  voltarPara?: string,
  alteracao?: string | string[],
) {
  const { operacional, documentos } = await carregarClienteParaPagina(
    id,
    sessao.papel,
    sessao.setor,
  );
  if (operacional?.ok && !operacional.value) redirect("/");
  const cliente = operacional?.ok ? operacional.value : null;
  const secoes = cliente ? await secoesDaFicha(id, sessao, voltarPara) : {};

  return (
    <EditarCadastroOperacionalPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      titulo={cliente?.empresa ?? "Não foi possível carregar o cliente"}
      voltarHref={hrefSeguro(voltarPara)}
      {...secoes}
      formulario={
        cliente ? (
          <CartaoDaTela>
            <DadosEmLista
              dados={[
                { rotulo: "CNPJ", valor: formatarCnpj(cliente.cnpj) },
                { rotulo: "Regime", valor: REGIME_LABEL[cliente.regime] ?? cliente.regime },
              ]}
            />
            <DocumentoContratualDoClienteContainer
              clienteId={id}
              documentosIniciais={documentos?.ok ? documentos.value : undefined}
              alteracaoEmFoco={alteracaoEmFocoDaUrl(alteracao)}
            />
          </CartaoDaTela>
        ) : (
          falhaDaSecao(id, "o Cliente", voltarPara)
        )
      }
    />
  );
}

export default async function Page({ params, searchParams }: Props) {
  const { id } = await params;
  const { voltarPara, alteracao, aba } = await searchParams;
  const sessao = await exigirSessao();
  const composicao = composicaoDoCadastro(sessao);
  if (composicao.tela === "adm")
    return cadastroDoAdm(id, sessao, composicao.anexarAlteracao, voltarPara, alteracao);
  if (composicao.tela === "societario")
    return clienteDoSocietario(id, sessao, voltarPara, alteracao);
  const dadosEditaveis = composicao.podeEditarDados
    ? carregarDadosDoCliente(id)
    : Promise.resolve(null);
  const cadastroRhDoAdmin =
    sessao.papel === "admin" ? carregarCadastroRhCliente(id) : Promise.resolve(null);
  const cadastroDoRh = composicao.tela === "rh";
  const carga = await carregarClienteParaPagina(id, sessao.papel, sessao.setor);
  const { rh, operacional, documentos } = carga;
  const carregado = rh ?? operacional;
  if (carregado && !carregado.ok) {
    return (
      <EditarCadastroOperacionalPage
        header={
          <CabecalhoDoShellContainer
            sessao={sessao}
            sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
          />
        }
        titulo="Não foi possível carregar o cliente"
        voltarHref={hrefSeguro(voltarPara)}
        formulario={
          <FalhaDeCarga
            texto="Houve um erro ao ler os dados. Tente novamente."
            tentarNovamenteHref={hrefDaPagina(id, voltarPara)}
          />
        }
      />
    );
  }
  if (!carregado?.value) redirect("/");

  const { noCadastro: atribuiNoCadastro, noSetor: atribuiNoSetor } = ondeAtribuirResponsavel(
    sessao.papel,
    sessao.setor,
    sessao.setorEhRecepcao,
  );
  const responsavelDoSetor = atribuiNoSetor ? await carregarResponsavelDoSetor(id) : null;
  const { readOnly } = composicao;
  const dados = await dadosEditaveis;
  const acompanhamentoRh = await acompanhamentoRhDoCliente(id, sessao);
  const observacoesRhDoAdmin = await cadastroRhDoAdmin;

  const faixasDoAdmin =
    sessao.papel === PAPEL_ADMIN ? await faixasSemResponsavel(sessao, id) : undefined;

  const campoResponsavel =
    atribuiNoSetor && responsavelDoSetor?.ok ? (
      <ResponsavelDoSetorContainer
        clienteId={id}
        setorRotulo={sessao.setorRotulo}
        atual={responsavelDoSetor.value}
        embutido={cadastroDoRh}
      />
    ) : undefined;
  const responsavelRh = !cadastroDoRh
    ? undefined
    : (campoResponsavel ?? <CampoResponsavel editavel={false} nomeAtual={sessao.nome} />);

  const dadosCarregados = dados?.ok ? (dados.value ?? undefined) : undefined;

  const formulario = montarFormulario(carga, sessao, {
    readOnly,
    atribuiNoCadastro,
    dadosDoCliente: dadosCarregados,
    identificacao:
      dados && !dadosCarregados
        ? secaoDosDadosDoCliente(dados, hrefDaPagina(id, voltarPara))
        : undefined,
    voltarPara,
    alteracao,
    podeAnexar: composicao.anexarAlteracao,
    responsavelRh,
    acompanhamentoRh,
  });
  const secoes = await secoesDaFicha(id, sessao, voltarPara);

  const conteudo = {
    alteracoesContratuais: composicao.anexarAlteracao ? (
      <AnexarAlteracaoContratualContainer
        clienteId={id}
        documentosIniciais={documentos?.ok ? documentos.value : undefined}
      />
    ) : undefined,
    responsavelDoSetor: cadastroDoRh ? undefined : (campoResponsavel ?? faixasDoAdmin),
    acompanhamentoRh: cadastroDoRh ? undefined : acompanhamentoRh,
    observacoesRh:
      observacoesRhDoAdmin?.ok && observacoesRhDoAdmin.value ? (
        <ObservacoesDoRhContainer
          clienteId={id}
          observacoesIniciais={observacoesRhDoAdmin.value.observacoes}
        />
      ) : undefined,
    ...secoes,
    formulario,
  };
  const abaAtiva = sessao.papel === PAPEL_ADMIN ? abaDaUrl(aba) : undefined;

  return (
    <EditarCadastroOperacionalPage
      header={
        <CabecalhoDoShellContainer
          sessao={sessao}
          sino={<SinoNotificacoesContainer usuarioId={sessao.id} />}
        />
      }
      titulo={tituloDaPagina(readOnly)}
      voltarHref={hrefSeguro(voltarPara)}
      abas={
        abaAtiva && {
          ativa: abaAtiva,
          itens: ABAS_DO_ADMIN.map(({ valor, rotulo }) => ({
            valor,
            rotulo,
            href: hrefDaPagina(id, voltarPara, valor),
          })),
        }
      }
      {...(abaAtiva ? secoesDaAba(abaAtiva, conteudo) : conteudo)}
    />
  );
}
