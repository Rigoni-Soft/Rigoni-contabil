import { z } from "zod";

import type {
  AtividadeSugeridaDto,
  ConsultaDeCnpjDto,
} from "@/modules/fichas/application/dtos/ficha.dto";
import type { ConsultorDeCnpjPort } from "@/modules/fichas/application/ports/out/consultor-de-cnpj.provider";
import type { AppError } from "@/shared/errors/app.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ServicoExternoError } from "@/shared/errors/servico-externo.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const TIMEOUT_MS = 8_000;
const TAMANHO_MAXIMO_DO_CORPO = 256 * 1024;
const MENSAGEM_DE_FALHA = "Não foi possível consultar o CNPJ agora. Preencha os dados à mão.";

async function lerCorpo(resposta: Response): Promise<unknown> {
  const corpo = await resposta.text();
  if (corpo.length > TAMANHO_MAXIMO_DO_CORPO) throw new Error("Resposta grande demais.");
  return JSON.parse(corpo);
}

const texto = z.union([z.string(), z.number()]).nullish();

const principalSchema = z.object({
  cnpj: z.string(),
  razao_social: z.string(),
  nome_fantasia: texto,
  descricao_porte: texto,
  descricao_situacao_cadastral: texto,
  data_inicio_atividade: texto,
  ddd_telefone_1: texto,
  email: texto,
  cep: texto,
  logradouro: texto,
  numero: texto,
  complemento: texto,
  bairro: texto,
  municipio: texto,
  uf: texto,
  cnae_fiscal: texto,
  cnae_fiscal_descricao: texto,
  cnaes_secundarios: z.array(z.object({ codigo: texto, descricao: texto })).nullish(),
  qsa: z.array(z.object({ nome_socio: texto })).nullish(),
});

const reservaSchema = z.object({
  razao_social: z.string(),
  porte: z.object({ descricao: texto }).nullish(),
  socios: z.array(z.object({ nome: texto })).nullish(),
  estabelecimento: z.object({
    cnpj: z.string(),
    nome_fantasia: texto,
    situacao_cadastral: texto,
    data_inicio_atividade: texto,
    ddd1: texto,
    telefone1: texto,
    email: texto,
    cep: texto,
    tipo_logradouro: texto,
    logradouro: texto,
    numero: texto,
    complemento: texto,
    bairro: texto,
    cidade: z.object({ nome: texto }).nullish(),
    estado: z.object({ sigla: texto }).nullish(),
    atividade_principal: z.object({ subclasse: texto, descricao: texto }).nullish(),
    atividades_secundarias: z.array(z.object({ subclasse: texto, descricao: texto })).nullish(),
    inscricoes_estaduais: z
      .array(
        z.object({
          inscricao_estadual: texto,
          ativo: z.boolean().nullish(),
          estado: z.object({ sigla: texto }).nullish(),
        }),
      )
      .nullish(),
  }),
});

type Principal = z.infer<typeof principalSchema>;
type Reserva = z.infer<typeof reservaSchema>;
type Resposta = Result<ConsultaDeCnpjDto, AppError>;

const aTexto = (valor: string | number | null | undefined): string =>
  valor === null || valor === undefined ? "" : String(valor).trim();
const ouNulo = (valor: string | number | null | undefined): string | null => aTexto(valor) || null;
const digitos = (valor: string | number | null | undefined): string =>
  aTexto(valor).replace(/\D/g, "");

function atividade(
  codigo: string | number | null | undefined,
  descricao: string | number | null | undefined,
): AtividadeSugeridaDto | null {
  const cnae = digitos(codigo);
  return cnae.length === 7 ? { cnae, descricao: aTexto(descricao) } : null;
}

function comoLista<T>(itens: (T | null)[]): T[] {
  return itens.filter((item): item is T => item !== null);
}

function nomes(lista: (string | number | null | undefined)[] | null | undefined): string[] {
  return comoLista((lista ?? []).map((nome) => ouNulo(nome)));
}

function doPrincipal(dados: Principal, consultadoEm: string): ConsultaDeCnpjDto {
  return {
    cnpj: digitos(dados.cnpj),
    razaoSocial: dados.razao_social,
    nomeFantasia: ouNulo(dados.nome_fantasia),
    porte: ouNulo(dados.descricao_porte),
    situacaoCadastral: ouNulo(dados.descricao_situacao_cadastral),
    dataDeAbertura: ouNulo(dados.data_inicio_atividade),
    telefone: ouNulo(digitos(dados.ddd_telefone_1)),
    email: ouNulo(dados.email)?.toLowerCase() ?? null,
    endereco: {
      cep: digitos(dados.cep),
      logradouro: aTexto(dados.logradouro),
      numero: aTexto(dados.numero),
      complemento: aTexto(dados.complemento),
      bairro: aTexto(dados.bairro),
      cidade: aTexto(dados.municipio),
      uf: aTexto(dados.uf),
    },
    atividadePrincipal: atividade(dados.cnae_fiscal, dados.cnae_fiscal_descricao),
    atividadesSecundarias: comoLista(
      (dados.cnaes_secundarios ?? []).map((a) => atividade(a.codigo, a.descricao)),
    ),
    nomesDosSocios: nomes((dados.qsa ?? []).map((s) => s.nome_socio)),
    inscricaoEstadual: null,
    consultadoEm,
  };
}

function inscricaoDaReserva(dados: Reserva, uf?: string): string | null {
  const todas = dados.estabelecimento.inscricoes_estaduais ?? [];
  const ativas = todas.filter((i) => i.ativo !== false && ouNulo(i.inscricao_estadual));
  const daUf = uf ? ativas.filter((i) => aTexto(i.estado?.sigla) === uf) : ativas;
  return ouNulo((daUf[0] ?? ativas[0])?.inscricao_estadual);
}

function daReserva(dados: Reserva, consultadoEm: string): ConsultaDeCnpjDto {
  const e = dados.estabelecimento;
  const uf = aTexto(e.estado?.sigla);
  return {
    cnpj: digitos(e.cnpj),
    razaoSocial: dados.razao_social,
    nomeFantasia: ouNulo(e.nome_fantasia),
    porte: ouNulo(dados.porte?.descricao),
    situacaoCadastral: ouNulo(e.situacao_cadastral),
    dataDeAbertura: ouNulo(e.data_inicio_atividade),
    telefone: ouNulo(`${digitos(e.ddd1)}${digitos(e.telefone1)}`),
    email: ouNulo(e.email)?.toLowerCase() ?? null,
    endereco: {
      cep: digitos(e.cep),
      logradouro: [aTexto(e.tipo_logradouro), aTexto(e.logradouro)].filter(Boolean).join(" "),
      numero: aTexto(e.numero),
      complemento: aTexto(e.complemento),
      bairro: aTexto(e.bairro),
      cidade: aTexto(e.cidade?.nome),
      uf,
    },
    atividadePrincipal: atividade(
      e.atividade_principal?.subclasse,
      e.atividade_principal?.descricao,
    ),
    atividadesSecundarias: comoLista(
      (e.atividades_secundarias ?? []).map((a) => atividade(a.subclasse, a.descricao)),
    ),
    nomesDosSocios: nomes((dados.socios ?? []).map((s) => s.nome)),
    inscricaoEstadual: inscricaoDaReserva(dados, uf),
    consultadoEm,
  };
}

export class ConsultorDeCnpjHttpGateway implements ConsultorDeCnpjPort {
  constructor(
    private readonly principal: string,
    private readonly reserva: string,
    private readonly http: typeof fetch = fetch,
    private readonly agora: () => Date = () => new Date(),
  ) {}

  async consultar(cnpj: string): Promise<Result<ConsultaDeCnpjDto, AppError>> {
    const consultadoEm = this.agora().toISOString();
    const primeira = await this.pelaPrincipal(cnpj, consultadoEm);
    if (primeira.ok) return this.completarComInscricao(primeira, cnpj);
    if (primeira.error instanceof NotFoundError) return primeira;
    const segunda = await this.pelaReserva(cnpj, consultadoEm);
    return segunda.ok || segunda.error instanceof NotFoundError ? segunda : primeira;
  }

  private async completarComInscricao(
    base: Resposta & { ok: true },
    cnpj: string,
  ): Promise<Resposta> {
    if (base.value.inscricaoEstadual) return base;
    const reserva = await this.pelaReserva(cnpj, base.value.consultadoEm);
    if (!reserva.ok) return base;
    return ok({ ...base.value, inscricaoEstadual: reserva.value.inscricaoEstadual });
  }

  private async pelaPrincipal(cnpj: string, consultadoEm: string): Promise<Resposta> {
    try {
      const resposta = await this.http(`${this.principal}/${cnpj}`, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (resposta.status === 404 || resposta.status === 400) {
        return err(new NotFoundError("CNPJ não encontrado."));
      }
      if (!resposta.ok) return err(new ServicoExternoError(MENSAGEM_DE_FALHA));
      const dados = principalSchema.safeParse(await lerCorpo(resposta));
      if (!dados.success) return err(new ServicoExternoError(MENSAGEM_DE_FALHA));
      return ok(doPrincipal(dados.data, consultadoEm));
    } catch {
      return err(new ServicoExternoError(MENSAGEM_DE_FALHA));
    }
  }

  private async pelaReserva(cnpj: string, consultadoEm: string): Promise<Resposta> {
    try {
      const resposta = await this.http(`${this.reserva}/${cnpj}`, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (resposta.status === 404) return err(new NotFoundError("CNPJ não encontrado."));
      if (!resposta.ok) return err(new ServicoExternoError(MENSAGEM_DE_FALHA));
      const dados = reservaSchema.safeParse(await lerCorpo(resposta));
      if (!dados.success) return err(new ServicoExternoError(MENSAGEM_DE_FALHA));
      return ok(daReserva(dados.data, consultadoEm));
    } catch {
      return err(new ServicoExternoError(MENSAGEM_DE_FALHA));
    }
  }
}
