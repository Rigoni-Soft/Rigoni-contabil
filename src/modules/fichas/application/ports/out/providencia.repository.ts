import type { ProvidenciaDoClienteDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { RegistroDeProvidencia } from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import type { AppError } from "@/shared/errors/app.error";
import type { ModeloDeProvidencia } from "@/shared/kernel/catalogo-de-providencias";
import type { Result } from "@/shared/kernel/result";

export type ProvidenciasLidasDaFicha = {
  catalogo: ModeloDeProvidencia[];
  registros: RegistroDeProvidencia[];
};

export type MarcaGravada = {
  chave: string;
  estado: string;
  data: string | null;
  observacao: string | null;
  valor: string | null;
  setorDoAcesso: string | null;
};

export interface ProvidenciaRepository {
  lerDaFicha(fichaId: string): Promise<Result<ProvidenciasLidasDaFicha, AppError>>;
  marcarNaFicha(fichaId: string, marca: MarcaGravada): Promise<Result<void, AppError>>;
  listarDoCliente(clienteId: string): Promise<Result<ProvidenciaDoClienteDto[], AppError>>;
  marcarNoCliente(clienteId: string, marca: MarcaGravada): Promise<Result<void, AppError>>;
}
