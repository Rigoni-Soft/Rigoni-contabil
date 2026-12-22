import type { AtalhoDeLink } from "@/presentation/components/atoms/link-de-acao.component";
import type { EventoDaFicha } from "@/presentation/components/organisms/linha-do-tempo-da-ficha.component";
import type { ContatoDaFicha } from "@/presentation/components/organisms/passo-contatos.component";
import type { ValoresDoPassoDocumentos } from "@/presentation/components/organisms/passo-documentos.component";
import type { ValoresDoPassoEndereco } from "@/presentation/components/organisms/passo-endereco.component";
import type { ValoresDoPassoImovel } from "@/presentation/components/organisms/passo-imovel.component";
import type { SocioDaFicha } from "@/presentation/components/organisms/passo-socios.component";
import type { ValoresDoPassoTransferencia } from "@/presentation/components/organisms/passo-transferencia.component";
import type { ValoresDoPassoValores } from "@/presentation/components/organisms/passo-valores.component";
import type { PendenciaDoPasso } from "@/presentation/components/organisms/pendencias-da-ficha.component";
import type { PassoDaTrilhaItem } from "@/presentation/components/organisms/trilha-de-passos.component";
import { formatarCnpj } from "@/presentation/lib/cnpj-mask";
import type {
  EventoDaLinhaDoTempoDto,
  FichaDto,
} from "@/modules/fichas/application/dtos/ficha.dto";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { formatarDataIso, FORMATO_DATA_ISO } from "@/shared/kernel/data-iso";
import {
  MENSAGEM_DATA,
  MENSAGEM_DATA_DE_INICIO,
  MENSAGEM_ESCRITORIO_ANTIGO,
  MENSAGEM_NOME,
  MENSAGEM_REGIME,
  pendenciasMinimasDaAbertura,
  pendenciasMinimasDaTransferencia,
} from "@/shared/kernel/minimos-da-ficha";
import { PAPEL_ADMIN } from "@/shared/kernel/papeis";
import { REGIME_LABEL, REGIMES } from "@/shared/kernel/regimes";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

export const dadosDoProspect = ({ nome, contato }: { nome: string; contato: string }) => [
  { rotulo: "Preenchido pelo prospect", valor: nome },
  { rotulo: "Contato", valor: contato },
];

export const PASSO_DA_REVISAO = "revisao";

export type PassoDoAssistente =
  | "empresa"
  | "atividade"
  | "endereco"
  | "imovel"
  | "contatos"
  | "socios"
  | "valores"
  | "documentos"
  | typeof PASSO_DA_REVISAO;

export type TipoDoAssistente = "abertura" | "transferencia" | "alteracao";

export type DadosDaFicha = {
  empresa: ValoresDoPassoTransferencia;
  endereco: ValoresDoPassoEndereco;
  imovel: ValoresDoPassoImovel;
  contatos: { contatos: ContatoDaFicha[] };
  socios: { socios: SocioDaFicha[] };
  valores: ValoresDoPassoValores;
  documentos: ValoresDoPassoDocumentos;
};

export type PassoComDados = keyof DadosDaFicha;

const ROTULOS: Record<PassoDoAssistente, string> = {
  empresa: "Empresa",
  atividade: "Atividade",
  endereco: "Endereço",
  imovel: "Imóvel e áreas",
  contatos: "Contatos",
  socios: "Sócios",
  valores: "Valores",
  documentos: "Documentos",
  [PASSO_DA_REVISAO]: "Revisão",
};

const ORDEM: PassoDoAssistente[] = [
  "empresa",
  "atividade",
  "endereco",
  "imovel",
  "contatos",
  "socios",
  "valores",
  "documentos",
  PASSO_DA_REVISAO,
];

export const REGIMES_DA_FICHA: Array<[string, string]> = REGIMES.map((regime) => [
  regime,
  REGIME_LABEL[regime],
]);
export const PORTES: Array<[string, string]> = [
  ["mei", "MEI"],
  ["me", "Microempresa"],
  ["epp", "Empresa de pequeno porte"],
  ["demais", "Demais"],
];
export const TIPOS_DE_IMOVEL: Array<[string, string]> = [
  ["proprio", "Próprio"],
  ["alugado", "Alugado"],
  ["cedido", "Cedido"],
];
export const SITUACOES_DO_CORPO_DE_BOMBEIROS: Array<[string, string]> = [
  ["avcb", "AVCB"],
  ["clcb", "CLCB"],
  ["em_andamento", "Em andamento"],
  ["dispensado", "Dispensado"],
];

const TIPOS: Record<string, string> = {
  abertura: "Abertura",
  alteracao: "Alteração",
  baixa: "Baixa",
  transferencia: "Transferência",
};
const ESTADOS: Record<string, string> = {
  rascunho: "Rascunho",
  enviada: "Preenchido pelo prospect",
  em_complemento_do_adm: "Em complemento do ADM",
  aguardando_confirmacao: "Aguardando confirmação",
  confirmada: "Confirmado",
  concluida: "Concluído",
  devolvida: "Devolvido",
  cancelada: "Cancelado",
};
const EVENTOS: Record<string, string> = {
  criada: "Formulário criado",
  enviada: "Formulário enviado",
  enviada_ao_adm: "Formulário enviado ao ADM",
  confirmada: "Formulário confirmado",
  devolvida: "Formulário devolvido",
  verificada: "Formulário verificado",
  delegada: "Confirmação delegada",
  delegacao_revogada: "Delegação revogada",
  link_gerado: "Link de formulário gerado",
  link_revogado: "Link de formulário revogado",
  preenchida_pelo_prospect: "Preenchido pelo prospect",
  enviada_pelo_prospect: "Enviado pelo prospect",
  cancelada: "Formulário cancelado",
  cancelada_por_abandono: "Formulário cancelado por abandono",
};
const COM_ENVOLVIDO: Record<string, string> = {
  delegada: "a",
  delegacao_revogada: "de",
};
const SETORES_DOS_LIDERES: Record<string, string> = {
  administrativo: "ADM",
  societario: "Societário",
};

export const tiposParaOFiltro = (): Array<[string, string]> => Object.entries(TIPOS);
export const estadosParaOFiltro = (): Array<[string, string]> => Object.entries(ESTADOS);
export const rotuloDoTipo = (tipo: string): string => TIPOS[tipo] ?? tipo;
export const rotuloDoEstado = (estado: string): string => ESTADOS[estado] ?? estado;

export function quandoFormatado(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short",
  });
}

function rotuloDoEvento(evento: string, tipo: string): string {
  if (evento === "concluida") return `${rotuloDoTipo(tipo)} concluída`;
  return EVENTOS[evento] ?? evento;
}

export function eventosDaFicha(eventos: EventoDaLinhaDoTempoDto[], tipo: string): EventoDaFicha[] {
  return eventos.map((evento) => {
    const rotulo = rotuloDoEvento(evento.evento, tipo);
    const ligacao = COM_ENVOLVIDO[evento.evento];
    return {
      id: evento.id,
      rotulo:
        ligacao && evento.envolvidoNome ? `${rotulo} ${ligacao} ${evento.envolvidoNome}` : rotulo,
      detalhe: evento.motivo ? `Motivo: ${evento.motivo}` : undefined,
      autor: evento.atorNome,
      quando: quandoFormatado(evento.criadoEm),
    };
  });
}

export function motivoDaDevolucao(
  estado: string,
  eventos: EventoDaLinhaDoTempoDto[],
): string | undefined {
  if (estado !== "devolvida") return undefined;
  return eventos.findLast((evento) => evento.evento === "devolvida")?.motivo ?? undefined;
}

export const hrefDoClienteCriado = (clienteId: string): string => `/clientes/${clienteId}`;

export function atalhoDoCnpjEmUso(campos?: Record<string, string[]>): AtalhoDeLink | undefined {
  const cliente = campos?.clienteId?.[0];
  if (cliente) {
    const rotulo = campos?.clienteInativo ? "Abrir o Cliente e reativá-lo" : "Abrir o Cliente";
    return { href: hrefDoClienteCriado(cliente), rotulo };
  }
  const outra = campos?.fichaId?.[0];
  return outra
    ? { href: `${ROTA_FICHAS}/${outra}`, rotulo: "Abrir o outro formulário" }
    : undefined;
}

export const rotuloDoLider = ({ nome, setor }: { nome: string; setor: string }): string =>
  `${nome} (Líder do ${SETORES_DOS_LIDERES[setor] ?? setor})`;

const texto = (valor: unknown): string => (typeof valor === "string" ? valor : "");
const numeroComoTexto = (valor: unknown): string =>
  typeof valor === "number" ? String(valor).replace(".", ",") : "";

function lista(valor: unknown): Record<string, unknown>[] {
  return Array.isArray(valor)
    ? valor.filter((item): item is Record<string, unknown> => typeof item === "object" && !!item)
    : [];
}

export function dadosIniciais(passos: FichaDto["passos"]): DadosDaFicha {
  const empresa = passos.empresa ?? {};
  const endereco = passos.endereco ?? {};
  const imovel = passos.imovel ?? {};
  const valores = passos.valores ?? {};
  const certificado = (passos.documentos?.certificadoDigital ?? {}) as Record<string, unknown>;
  const opcoes = Array.isArray(empresa.razaoSocial) ? empresa.razaoSocial.map(texto) : [];
  return {
    empresa: {
      razaoSocial: [opcoes[0] ?? "", opcoes[1] ?? "", opcoes[2] ?? ""],
      data: texto(empresa.data),
      regime: texto(empresa.regime),
      porte: texto(empresa.porte),
      nomeFantasia: texto(empresa.nomeFantasia),
      telefone: texto(empresa.telefone),
      email: texto(empresa.email),
      cnpj: texto(empresa.cnpj),
      escritorioAntigo: texto(empresa.escritorioAntigo),
      dataDeInicio: texto(empresa.dataDeInicio),
      consultaEm: texto(empresa.consultaEm),
      // O fim da responsabilidade só existe no formulário de Cliente com baixa; a chave segue como veio
      // (apagada, "", é a reativação) e nunca nasce em quem não a tinha.
      ...(Object.hasOwn(empresa, "dataDeFim") ? { dataDeFim: texto(empresa.dataDeFim) } : {}),
    },
    endereco: {
      cep: texto(endereco.cep),
      logradouro: texto(endereco.logradouro),
      numero: texto(endereco.numero),
      complemento: texto(endereco.complemento),
      bairro: texto(endereco.bairro),
      cidade: texto(endereco.cidade),
      uf: texto(endereco.uf),
    },
    imovel: {
      inscricaoImobiliaria: texto(imovel.inscricaoImobiliaria),
      tipoDoImovel: texto(imovel.tipoDoImovel),
      areaTotal: texto(imovel.areaTotal),
      areaDoEstabelecimento: texto(imovel.areaDoEstabelecimento),
      corpoDeBombeiros: texto(imovel.corpoDeBombeiros),
    },
    contatos: {
      contatos: lista(passos.contatos?.contatos).map((contato) => ({
        nome: texto(contato.nome),
        telefone: texto(contato.telefone),
        email: texto(contato.email),
      })),
    },
    socios: {
      socios: lista(passos.socios?.socios).map((socio, indice) => ({
        id: texto(socio.id) || String(indice),
        tipo: socio.tipo === "pj" ? "pj" : "pf",
        nome: texto(socio.nome),
        identificacao: texto(socio.identificacao),
        participacao: numeroComoTexto(socio.participacao),
        administrador: socio.administrador === true,
      })),
    },
    documentos: {
      certificadoDigital: {
        tem: certificado.tem === true,
        validade: texto(certificado.validade),
      },
    },
    valores: {
      despesasDeAbertura: numeroComoTexto(valores.despesasDeAbertura),
      honorariosMensais: numeroComoTexto(valores.honorariosMensais),
      balancoAnual: numeroComoTexto(valores.balancoAnual),
      irpjAnual: numeroComoTexto(valores.irpjAnual),
    },
  };
}

const DIGITOS = /\D/g;

function numeroOuNulo(valor: string): number | null {
  const limpo = valor.trim().replace(/\./g, "").replace(",", ".");
  if (limpo === "") return null;
  const numero = Number(limpo);
  return Number.isFinite(numero) && numero >= 0 ? numero : null;
}

export function dadosParaSalvar(
  passo: PassoComDados,
  dados: DadosDaFicha,
): Record<string, unknown> {
  if (passo === "empresa") {
    const { razaoSocial, cnpj, escritorioAntigo, dataDeInicio, consultaEm, ...resto } =
      dados.empresa;
    const daTransferencia = { cnpj, escritorioAntigo, dataDeInicio, consultaEm };
    return {
      ...resto,
      ...Object.fromEntries(Object.entries(daTransferencia).filter(([, valor]) => valor !== "")),
      razaoSocial: razaoSocial.map((nome) => nome.trim()).filter(Boolean),
    };
  }
  if (passo === "endereco") {
    return { ...dados.endereco, cep: dados.endereco.cep.replace(DIGITOS, "") };
  }
  if (passo === "socios") {
    return {
      socios: dados.socios.socios.map((socio) => ({
        ...socio,
        identificacao: socio.identificacao.replace(DIGITOS, ""),
        participacao: numeroOuNulo(socio.participacao),
      })),
    };
  }
  if (passo === "valores") {
    const { despesasDeAbertura, honorariosMensais, balancoAnual, irpjAnual } = dados.valores;
    return {
      despesasDeAbertura: numeroOuNulo(despesasDeAbertura),
      honorariosMensais: numeroOuNulo(honorariosMensais),
      balancoAnual: numeroOuNulo(balancoAnual),
      irpjAnual: numeroOuNulo(irpjAnual),
    };
  }
  return { ...dados[passo] };
}

const EMAIL = /^[^@\s]+@[^@\s]+$/;

export type CampoObrigatorioDaEmpresa =
  "razaoSocial" | "data" | "regime" | "escritorioAntigo" | "dataDeInicio";
export type ErrosDaEmpresa = Partial<Record<CampoObrigatorioDaEmpresa, string>>;

export function errosDaEmpresa(
  empresa: DadosDaFicha["empresa"],
  tocados: ReadonlySet<CampoObrigatorioDaEmpresa>,
  tipo: TipoDoAssistente = "abertura",
): ErrosDaEmpresa {
  const erros: ErrosDaEmpresa = {};
  if (tipo === "alteracao") return erros;
  if (tipo === "transferencia") {
    if (tocados.has("escritorioAntigo") && !empresa.escritorioAntigo.trim()) {
      erros.escritorioAntigo = MENSAGEM_ESCRITORIO_ANTIGO;
    }
    if (tocados.has("dataDeInicio") && !empresa.dataDeInicio) {
      erros.dataDeInicio = MENSAGEM_DATA_DE_INICIO;
    }
    return erros;
  }
  if (tocados.has("razaoSocial") && !empresa.razaoSocial[0]?.trim()) {
    erros.razaoSocial = MENSAGEM_NOME;
  }
  if (tocados.has("data") && !empresa.data) erros.data = MENSAGEM_DATA;
  if (tocados.has("regime") && !empresa.regime) erros.regime = MENSAGEM_REGIME;
  return erros;
}

const minimosDoEnvio = (dados: DadosDaFicha, tipo: TipoDoAssistente): string[] => {
  if (tipo === "alteracao") return [];
  const passos = { empresa: dadosParaSalvar("empresa", dados) };
  return tipo === "transferencia"
    ? pendenciasMinimasDaTransferencia(passos)
    : pendenciasMinimasDaAbertura(passos);
};

function pendenciasDaEmpresa(dados: DadosDaFicha, tipo: TipoDoAssistente): string[] {
  const pendencias = minimosDoEnvio(dados, tipo);
  const { email } = dados.empresa;
  if (email && !EMAIL.test(email)) pendencias.push("O e-mail está inválido.");
  return pendencias;
}

function pendenciasDosContatos({ contatos }: DadosDaFicha): string[] {
  if (contatos.contatos.length === 0) {
    return ["Informe ao menos um canal de contato: telefone ou e-mail."];
  }
  return contatos.contatos.flatMap((contato, indice) =>
    contato.telefone.trim() || contato.email.trim()
      ? []
      : [`O contato ${indice + 1} precisa de telefone ou e-mail.`],
  );
}

function pendenciasDosSocios({ socios }: DadosDaFicha): string[] {
  const pendencias: string[] = [];
  const soma = socios.socios.reduce((total, s) => total + (numeroOuNulo(s.participacao) ?? 0), 0);
  if (socios.socios.length > 0 && Math.abs(soma - 100) > 0.001) {
    pendencias.push("A participação dos sócios deve somar 100%.");
  }
  return pendencias;
}

export function pendenciasDaFicha(
  dados: DadosDaFicha,
  tipo: TipoDoAssistente = "abertura",
): PendenciaDoPasso[] {
  const porPasso: Array<[PassoDoAssistente, string[]]> = [
    ["empresa", pendenciasDaEmpresa(dados, tipo)],
    ["contatos", tipo === "alteracao" ? [] : pendenciasDosContatos(dados)],
    ["socios", pendenciasDosSocios(dados)],
  ];
  return porPasso
    .filter(([, mensagens]) => mensagens.length > 0)
    .map(([passoId, mensagens]) => ({ passoId, rotulo: ROTULOS[passoId], mensagens }));
}

export const tipoDoAssistente = (tipo: string): TipoDoAssistente =>
  tipo === "transferencia" || tipo === "alteracao" ? tipo : "abertura";

export const mostraADiferencaDaAlteracao = (
  ficha: { tipo: string; clienteId?: string | null; estado: string },
  comOAdm: boolean,
): boolean =>
  ficha.tipo === "alteracao" &&
  !!ficha.clienteId &&
  !comOAdm &&
  !["concluida", "cancelada"].includes(ficha.estado);

export const estaComOAdm = (estado: string, ator: Parameters<typeof pode>[0]): boolean =>
  estado === "devolvida" && (ator?.papel === PAPEL_ADMIN || !pode(ator, "completar_ficha"));

export const podeEnviar = (dados: DadosDaFicha, tipo: TipoDoAssistente = "abertura"): boolean =>
  minimosDoEnvio(dados, tipo).length === 0;

const FORA_DA_ALTERACAO: readonly PassoDoAssistente[] = ["imovel", "contatos", "documentos"];

export function passosDoAssistente(
  veValores: boolean,
  tipo: TipoDoAssistente = "abertura",
): PassoDoAssistente[] {
  return ORDEM.filter(
    (passo) =>
      (passo !== "valores" || veValores) &&
      !(tipo === "alteracao" && FORA_DA_ALTERACAO.includes(passo)),
  );
}

export function trilhaDoAssistente(
  veValores: boolean,
  atual: PassoDoAssistente,
  pendencias: PendenciaDoPasso[],
  enviada: boolean,
  tipo: TipoDoAssistente = "abertura",
): PassoDaTrilhaItem[] {
  const comPendencia = new Set(pendencias.map(({ passoId }) => passoId));
  return passosDoAssistente(veValores, tipo).map((id) => ({
    id,
    rotulo: ROTULOS[id],
    atual: id === atual,
    pendente: id === PASSO_DA_REVISAO ? !enviada && pendencias.length > 0 : comPendencia.has(id),
  }));
}

export function exibicaoDaTransferencia(empresa: { cnpj: string; consultaEm: string }) {
  const dia = empresa.consultaEm.slice(0, 10);
  return {
    cnpj: formatarCnpj(empresa.cnpj),
    consultadaEm: FORMATO_DATA_ISO.test(dia) ? formatarDataIso(dia).slice(0, 5) : null,
  };
}
