import type { ClienteDoSocietarioDto } from "@/modules/clientes/application/dtos/cliente-do-societario.dto";
import type { DadosDoClienteDto } from "@/modules/clientes/application/dtos/dados-do-cliente.dto";
import type { ParcelamentoSalvo } from "@/modules/clientes/application/ports/out/cliente-parcelamento.repository";
import type { ContatoProps } from "@/modules/clientes/domain/value-objects/contato.vo";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";
import type { SetorSlug } from "@/shared/kernel/setores";
import type { SituacaoDoCliente } from "@/shared/kernel/situacao-do-cliente";

export type ParcelamentoDto = Omit<ParcelamentoSalvo, "arquivoCaminho"> & { arquivoNome: string };

type DestinoDto = { id: string; contatoId: string; tipo: string | null; canal: string };
type TipoDeEnvioDto = { slug: string; rotulo: string };
export type DestinosDoSetorDto = { destinos: DestinoDto[]; tiposDeEnvio: TipoDeEnvioDto[] };

export type CadastroOperacionalClienteDto = DestinosDoSetorDto & {
  id: string;
  empresa: string;
  cnpj: string;
  regime: string;
  formaEnvio: string;
  contatos: ContatoProps[];
  documentoObrigatorio: string | null;
  dasStatus: string | null;
  dataEnvioDas: string | null;
  parcelamentos: ParcelamentoDto[];
  observacoesGerais: string;
  atividadeMes: { industria: boolean; comercio: boolean; servico: boolean };
  responsavelId: string | null;
  responsavelNome: string | null;
};

export type CadastroRhClienteDto = SugestaoClienteDto &
  DestinosDoSetorDto & {
    contatos: ContatoProps[];
    observacoes: string;
    parcelamentos: ParcelamentoDto[];
  };

export type ResponsavelOpcaoDto = { id: string; nome: string };

type SugestaoClienteDto = { id: string; empresa: string; cnpj: string };

export type ClienteDaBuscaDto = SugestaoClienteDto & {
  situacao: SituacaoDoCliente;
  iniciaEm: string | null;
};

export type ParcelamentoDoResumo = {
  codigo: string;
  interno: boolean;
  quitado: boolean;
  enviadoNoMes: boolean;
};

export type ResumoOperacionalRow = {
  clienteId: string;
  empresa: string;
  cnpj: string;
  documentoObrigatorio: string | null;
  dasStatus: string | null;
  parcelamentos: ParcelamentoDoResumo[];
  atividadeMes: { industria: boolean; comercio: boolean; servico: boolean };
  responsavelId: string | null;
  responsavelNome: string | null;
};

export interface ClienteQueryPort {
  buscarCadastroOperacional(
    clienteId: string,
  ): Promise<Result<CadastroOperacionalClienteDto | null, AppError>>;

  buscarDadosDoCliente(clienteId: string): Promise<Result<DadosDoClienteDto | null, AppError>>;

  buscarClienteDoSocietario(
    clienteId: string,
  ): Promise<Result<ClienteDoSocietarioDto | null, AppError>>;

  buscarCadastroRh(clienteId: string): Promise<Result<CadastroRhClienteDto | null, AppError>>;

  buscarPorTermo(
    termo: string,
    apenasSnMei: boolean,
    inativos?: boolean,
  ): Promise<Result<ClienteDaBuscaDto[], AppError>>;

  listarResumoOperacional(): Promise<Result<ResumoOperacionalRow[], AppError>>;

  listarResponsaveisElegiveis(setor: SetorSlug): Promise<Result<ResponsavelOpcaoDto[], AppError>>;

  buscarResponsavelDoSetor(
    clienteId: string,
    setor: SetorSlug,
  ): Promise<Result<ResponsavelOpcaoDto | null, AppError>>;
}
