import type {
  DelegavelDto,
  DocumentoDaFichaDto,
  EventoDaLinhaDoTempoDto,
  FichaResumoDto,
  ProvidenciaDoClienteDto,
} from "@/modules/fichas/application/dtos/ficha.dto";
import type { ArquivoDaFichaStorage } from "@/modules/fichas/application/ports/out/arquivo-da-ficha.provider";
import type { AtividadeRepository } from "@/modules/fichas/application/ports/out/atividade.repository";
import type { CnpjEmUsoRepository } from "@/modules/fichas/application/ports/out/cnpj-em-uso.repository";
import type {
  DocumentoDaFichaRepository,
  NovoDocumentoDaFicha,
} from "@/modules/fichas/application/ports/out/documento-da-ficha.repository";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import type {
  LinkDaFichaRepository,
  LinkGravadoDto,
} from "@/modules/fichas/application/ports/out/link-da-ficha.repository";
import type {
  EventoDeFicha,
  NotificadorPort,
} from "@/modules/fichas/application/ports/out/notificador.provider";
import type {
  FichaPeloTokenDto,
  ProspectRepository,
} from "@/modules/fichas/application/ports/out/prospect.repository";
import type {
  ProvidenciaRepository,
  ProvidenciasLidasDaFicha,
} from "@/modules/fichas/application/ports/out/providencia.repository";
import type {
  AtorDaSessaoDto,
  SessaoPort,
} from "@/modules/fichas/application/ports/out/sessao.provider";
import type { FichaRestaurar } from "@/modules/fichas/domain/builders/ficha.builder";
import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import type { AtividadeDaTabela } from "@/modules/fichas/domain/services/atividades-da-ficha.service";
import type { LocalDoCnpj } from "@/modules/fichas/domain/services/cnpj-em-uso.service";
import type { MarcaComChave } from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import type { AppError } from "@/shared/errors/app.error";
import { err, ok, type Result } from "@/shared/kernel/result";

import { CATALOGO_INICIAL_DE_PROVIDENCIAS } from "./catalogo-de-providencias-inicial";

export const ADMIN: AtorDaSessaoDto = { id: "admin-1", papel: "admin", setor: "administrativo" };
export const LIDER_ADM: AtorDaSessaoDto = {
  id: "adm-1",
  papel: "lider_setor",
  setor: "administrativo",
};
export const FUNCIONARIO_SOCIETARIO: AtorDaSessaoDto = {
  id: "soc-1",
  papel: "funcionario",
  setor: "societario",
};
export const LIDER_SOCIETARIO: AtorDaSessaoDto = {
  id: "soc-lider-1",
  papel: "lider_setor",
  setor: "societario",
};
export const LIDER_SN: AtorDaSessaoDto = {
  id: "sn-1",
  papel: "lider_setor",
  setor: "simples_nacional",
};
export const FUNCIONARIO_RECEPCAO: AtorDaSessaoDto = {
  id: "rec-1",
  papel: "funcionario",
  setor: "recepcao",
};

export const sessaoDe = (ator: AtorDaSessaoDto | null): SessaoPort => ({
  usuarioAtual: async () => ator,
});

export class FichaRepositoryEmMemoria implements FichaRepository {
  readonly fichas = new Map<string, Ficha>();
  readonly passosGravados: { fichaId: string; passo: string }[] = [];
  readonly dadosGravados: Record<string, unknown>[] = [];
  readonly enviadas: string[] = [];
  falhaAoGravar: AppError | null = null;
  readonly transicoes: unknown[][] = [];
  lideres: DelegavelDto[] = [];

  async criar(ficha: Ficha): Promise<Result<void, AppError>> {
    if (this.falhaAoGravar) return err(this.falhaAoGravar);
    this.fichas.set(ficha.id, ficha);
    return ok(undefined);
  }

  readonly alteracoesCriadas: { fichaId: string; clienteId: string; reativar?: boolean }[] = [];
  emConflito = false;

  async criarDeAlteracao(
    ficha: Ficha,
    clienteId: string,
    reativar?: boolean,
  ): Promise<Result<void, AppError>> {
    if (this.falhaAoGravar) return err(this.falhaAoGravar);
    this.fichas.set(ficha.id, ficha);
    this.alteracoesCriadas.push(
      reativar ? { fichaId: ficha.id, clienteId, reativar } : { fichaId: ficha.id, clienteId },
    );
    return ok(undefined);
  }

  readonly baixasCriadas: { fichaId: string; clienteId: string }[] = [];

  async criarDeBaixa(ficha: Ficha, clienteId: string): Promise<Result<void, AppError>> {
    if (this.falhaAoGravar) return err(this.falhaAoGravar);
    this.fichas.set(ficha.id, ficha);
    this.baixasCriadas.push({ fichaId: ficha.id, clienteId });
    return ok(undefined);
  }

  async alteracaoEmConflito(): Promise<Result<boolean, AppError>> {
    return ok(this.emConflito);
  }

  async buscarPorId(id: string): Promise<Result<Ficha | null, AppError>> {
    return ok(this.fichas.get(id) ?? null);
  }

  async salvarPasso(
    fichaId: string,
    passo: string,
    dados: Record<string, unknown> = {},
  ): Promise<Result<void, AppError>> {
    if (this.falhaAoGravar) return err(this.falhaAoGravar);
    this.passosGravados.push({ fichaId, passo });
    this.dadosGravados.push(dados);
    return ok(undefined);
  }

  async enviar(fichaId: string): Promise<Result<void, AppError>> {
    if (this.falhaAoGravar) return err(this.falhaAoGravar);
    this.enviadas.push(fichaId);
    return ok(undefined);
  }

  async confirmar(fichaId: string): Promise<Result<void, AppError>> {
    return this.transitar("confirmar", fichaId);
  }

  async verificar(fichaId: string): Promise<Result<void, AppError>> {
    return this.transitar("verificar", fichaId);
  }

  async devolver(fichaId: string, motivo: string): Promise<Result<void, AppError>> {
    return this.transitar("devolver", fichaId, motivo);
  }

  async delegar(fichaId: string, liderId: string): Promise<Result<void, AppError>> {
    return this.transitar("delegar", fichaId, liderId);
  }

  async revogarDelegacao(fichaId: string): Promise<Result<void, AppError>> {
    return this.transitar("revogarDelegacao", fichaId);
  }

  async cancelar(fichaId: string, motivo: string): Promise<Result<void, AppError>> {
    return this.transitar("cancelar", fichaId, motivo);
  }

  async pedirCancelamento(fichaId: string, justificativa: string): Promise<Result<void, AppError>> {
    return this.transitar("pedirCancelamento", fichaId, justificativa);
  }

  async decidirCancelamento(
    fichaId: string,
    anuir: boolean,
    motivo: string | null,
  ): Promise<Result<void, AppError>> {
    return this.transitar("decidirCancelamento", fichaId, anuir, motivo);
  }

  async delegaveis(): Promise<Result<DelegavelDto[], AppError>> {
    return ok(this.lideres);
  }

  private async transitar(...chamada: unknown[]): Promise<Result<void, AppError>> {
    if (this.falhaAoGravar) return err(this.falhaAoGravar);
    this.transicoes.push(chamada);
    return ok(undefined);
  }

  async listar(): Promise<Result<FichaResumoDto[], AppError>> {
    return ok(
      [...this.fichas.values()].map((ficha) => ({
        id: ficha.id,
        tipo: ficha.tipo.valor,
        estado: ficha.estado.valor,
        verificada: ficha.verificada,
        nome: null,
        criadaEm: "2026-12-10T10:00:00Z",
        atualizadaEm: "2026-12-10T10:00:00Z",
      })),
    );
  }

  async linhaDoTempo(): Promise<Result<EventoDaLinhaDoTempoDto[], AppError>> {
    return ok([]);
  }
}

export class LinkDaFichaRepositoryEmMemoria implements LinkDaFichaRepository {
  agora = new Date("2026-12-14T12:00:00Z");
  readonly hashes: string[] = [];
  readonly links: LinkGravadoDto[] = [];

  async buscar(): Promise<Result<LinkGravadoDto | null, AppError>> {
    return ok(this.links.at(-1) ?? null);
  }

  async gerar(
    _fichaId: string,
    tokenHash: string,
    semente: string,
  ): Promise<Result<void, AppError>> {
    this.revogarAtivo();
    this.hashes.push(tokenHash);
    this.links.push({
      expiraEm: this.emSeteDias(),
      revogadoEm: null,
      tokenHash,
      semente,
    });
    return ok(undefined);
  }

  async revogar(): Promise<Result<void, AppError>> {
    this.revogarAtivo();
    return ok(undefined);
  }

  private revogarAtivo(): void {
    this.links.forEach((link, indice) => {
      this.links[indice] = { ...link, revogadoEm: link.revogadoEm ?? this.agora.toISOString() };
    });
  }

  private emSeteDias(): string {
    return new Date(this.agora.getTime() + 7 * 86_400_000).toISOString();
  }
}

export class ProspectRepositoryEmMemoria implements ProspectRepository {
  readonly chamadas: unknown[][] = [];
  readonly limites: [string, number][] = [];
  consultas = 0;
  dentroDoLimite = true;
  private readonly ficha: FichaPeloTokenDto | null;

  esperados: unknown[][] = [];

  constructor(parcial: Partial<FichaPeloTokenDto> | null = {}) {
    this.ficha = parcial && {
      fichaId: "ficha-1",
      tipo: "abertura",
      estado: "rascunho",
      expiraEm: "2026-12-21T12:00:00Z",
      revogadoEm: null,
      aceitou: true,
      nome: null,
      contato: null,
      passos: {},
      documentos: [],
      ...parcial,
    };
  }

  async abrir(): Promise<Result<FichaPeloTokenDto | null, AppError>> {
    this.consultas += 1;
    return ok(this.ficha);
  }

  async consumir(
    _hash: string,
    tipo: "escrita" | "upload",
    maximo: number,
  ): Promise<Result<boolean, AppError>> {
    this.limites.push([tipo, maximo]);
    return ok(this.dentroDoLimite);
  }

  async aceitar(_hash: string, versao: string): Promise<Result<void, AppError>> {
    return this.gravar("aceitar", versao);
  }

  async identificar(_hash: string, nome: string, contato: string): Promise<Result<void, AppError>> {
    return this.gravar("identificar", nome, contato);
  }

  async salvarPasso(
    _hash: string,
    passo: string,
    dados: Record<string, unknown>,
    esperado?: unknown[],
  ): Promise<Result<void, AppError>> {
    if (esperado) this.esperados.push(esperado);
    return this.gravar("salvarPasso", passo, dados);
  }

  async registrarDocumento(
    _hash: string,
    documento: Omit<NovoDocumentoDaFicha, "fichaId">,
  ): Promise<Result<{ versao: number }, AppError>> {
    this.chamadas.push(["registrarDocumento", documento.categoria]);
    return ok({ versao: 1 });
  }

  async enviar(): Promise<Result<void, AppError>> {
    return this.gravar("enviar");
  }

  async cancelarAbandonadas(): Promise<Result<number, AppError>> {
    return ok(0);
  }

  private async gravar(...chamada: unknown[]): Promise<Result<void, AppError>> {
    this.chamadas.push(chamada);
    return ok(undefined);
  }
}

export class NotificadorEspiao implements NotificadorPort {
  readonly eventos: EventoDeFicha[] = [];

  async notificar(evento: EventoDeFicha): Promise<Result<void, AppError>> {
    this.eventos.push(evento);
    return ok(undefined);
  }
}

export function fichaDeAbertura(
  passos: Record<string, Record<string, unknown>> = {},
  estado = "rascunho",
  extra: Partial<
    Pick<
      FichaRestaurar,
      | "criadaPor"
      | "preenchidaPor"
      | "delegadoId"
      | "comOProspect"
      | "verificada"
      | "tipo"
      | "pontoSemVolta"
      | "pedidoDeCancelamento"
    >
  > = {},
): Ficha {
  const construida = Ficha.builder()
    .restaurar({
      id: "ficha-1",
      tipo: "abertura",
      estado,
      criadaPor: "adm-1",
      verificada: estado === "confirmada",
      passos,
      ...extra,
    })
    .build();
  if (!construida.ok) throw new Error(construida.error.message);
  return construida.value;
}

export const ODONTOLOGIA: AtividadeDaTabela = {
  cnae: "8630504",
  descricao: "Atividade odontológica",
  regimePossivel: "simples_nacional",
  anexos: ["III", "V"],
  elegivelFatorR: true,
};

export const ADVOCACIA: AtividadeDaTabela = {
  cnae: "6911701",
  descricao: "Serviços advocatícios",
  regimePossivel: "simples_nacional",
  anexos: ["IV"],
  elegivelFatorR: false,
};

export class AtividadeRepositoryEmMemoria implements AtividadeRepository {
  constructor(private readonly tabela: AtividadeDaTabela[] = [ODONTOLOGIA, ADVOCACIA]) {}

  async buscarPorCnae(cnae: string): Promise<Result<AtividadeDaTabela | null, AppError>> {
    return ok(this.tabela.find((atividade) => atividade.cnae === cnae) ?? null);
  }
}

export class DocumentoDaFichaRepositoryEmMemoria implements DocumentoDaFichaRepository {
  readonly documentos: DocumentoDaFichaDto[] = [];
  readonly caminhos = new Map<string, string>();
  falhaAoRegistrar: AppError | null = null;

  async listar(): Promise<Result<DocumentoDaFichaDto[], AppError>> {
    return ok([...this.documentos]);
  }

  async registrar(documento: NovoDocumentoDaFicha): Promise<Result<{ versao: number }, AppError>> {
    if (this.falhaAoRegistrar) return err(this.falhaAoRegistrar);
    const versao =
      this.documentos.filter(
        (doc) =>
          doc.categoria === documento.categoria &&
          doc.socioRef === documento.socioRef &&
          doc.rotulo === documento.rotulo,
      ).length + 1;
    this.documentos.push({
      id: documento.id,
      categoria: documento.categoria,
      socioRef: documento.socioRef,
      rotulo: documento.rotulo,
      versao,
      nomeDoArquivo: documento.nomeDoArquivo,
      tipoMime: documento.tipoMime,
      tamanhoEmBytes: documento.tamanhoEmBytes,
      enviadoEm: "2026-12-10T10:00:00Z",
    });
    this.caminhos.set(documento.id, documento.caminho);
    return ok({ versao });
  }

  async remover(documentoId: string): Promise<Result<{ caminho: string }, AppError>> {
    const indice = this.documentos.findIndex((doc) => doc.id === documentoId);
    this.documentos.splice(indice, 1);
    return ok({ caminho: this.caminhos.get(documentoId) ?? "" });
  }
}

export class ArquivoDaFichaStorageEmMemoria implements ArquivoDaFichaStorage {
  async link(caminho: string) {
    return ok(`https://arquivos.test/${caminho}`);
  }

  readonly enviados: string[] = [];
  readonly removidos: string[] = [];

  async enviar(caminho: string): Promise<Result<void, AppError>> {
    this.enviados.push(caminho);
    return ok(undefined);
  }

  async remover(caminhos: string[]): Promise<Result<void, AppError>> {
    this.removidos.push(...caminhos);
    return ok(undefined);
  }

  async removerTodosDaFicha(fichaId: string): Promise<Result<void, AppError>> {
    this.removidos.push(`${fichaId}/*`);
    return ok(undefined);
  }
}

export class ProvidenciaRepositoryEmMemoria implements ProvidenciaRepository {
  readonly marcas: { alvo: string; marca: MarcaComChave }[] = [];
  readonly doCliente: ProvidenciaDoClienteDto[] = [];
  falhaAoLer: AppError | null = null;
  falhaAoMarcar: AppError | null = null;
  lidas: ProvidenciasLidasDaFicha = {
    catalogo: [...CATALOGO_INICIAL_DE_PROVIDENCIAS],
    registros: [],
  };

  async lerDaFicha(): Promise<Result<ProvidenciasLidasDaFicha, AppError>> {
    return this.falhaAoLer ? err(this.falhaAoLer) : ok(this.lidas);
  }

  async marcarNaFicha(fichaId: string, marca: MarcaComChave): Promise<Result<void, AppError>> {
    if (this.falhaAoMarcar) return err(this.falhaAoMarcar);
    this.marcas.push({ alvo: fichaId, marca });
    return ok(undefined);
  }

  async listarDoCliente(): Promise<Result<ProvidenciaDoClienteDto[], AppError>> {
    return ok(this.doCliente);
  }

  async marcarNoCliente(clienteId: string, marca: MarcaComChave): Promise<Result<void, AppError>> {
    if (this.falhaAoMarcar) return err(this.falhaAoMarcar);
    this.marcas.push({ alvo: clienteId, marca });
    return ok(undefined);
  }
}

export const arquivoDeTeste = (nome = "rg.pdf", tipo = "application/pdf", bytes = 2048): File =>
  new File([new Uint8Array(bytes)], nome, { type: tipo });

export const EMPRESA_COMPLETA = {
  razaoSocial: ["Padaria Pão Quente Ltda", "Pão Quente Comércio Ltda"],
  data: "2026-12-15",
  regime: "simples_nacional",
};

export class CnpjEmUsoRepositoryEmMemoria implements CnpjEmUsoRepository {
  local: LocalDoCnpj | null = null;
  falha: AppError | null = null;
  readonly consultados: string[] = [];

  async onde(cnpj: string): Promise<Result<LocalDoCnpj | null, AppError>> {
    this.consultados.push(cnpj);
    return this.falha ? err(this.falha) : ok(this.local);
  }
}

export const EMPRESA_DE_TRANSFERENCIA = {
  razaoSocial: ["Transferida Ltda"],
  regime: "simples_nacional",
  cnpj: "11222333000181",
  escritorioAntigo: "Contábil Antiga",
  dataDeInicio: "2027-01-10",
};

export function fichaDeTransferencia(
  passos: Record<string, Record<string, unknown>> = {},
  estado = "rascunho",
): Ficha {
  const construida = Ficha.builder()
    .restaurar({
      id: "ficha-1",
      tipo: "transferencia",
      estado,
      criadaPor: "adm-1",
      verificada: estado === "confirmada",
      passos,
    })
    .build();
  if (!construida.ok) throw new Error(construida.error.message);
  return construida.value;
}

export const FICHA_CONFIRMAVEL = {
  empresa: EMPRESA_COMPLETA,
  atividade: { atividades: [{ ...ODONTOLOGIA, principal: true }] },
  socios: {
    socios: [{ id: "s1", tipo: "pf", nome: "Sócia de Teste", identificacao: "52998224725" }],
  },
};
