import type { ProvidenciaDoClienteDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type {
  MarcaComChave,
  RegistroDeProvidencia,
} from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import type { AppError } from "@/shared/errors/app.error";
import type { ModeloDeProvidencia } from "@/shared/kernel/catalogo-de-providencias";
import type { Result } from "@/shared/kernel/result";

export type ProvidenciasLidasDaFicha = {
  catalogo: ModeloDeProvidencia[];
  registros: RegistroDeProvidencia[];
  regimeAnterior?: string | null;
};

export interface ProvidenciaRepository {
  lerDaFicha(fichaId: string): Promise<Result<ProvidenciasLidasDaFicha, AppError>>;
  marcarNaFicha(fichaId: string, marca: MarcaComChave): Promise<Result<void, AppError>>;
  listarDoCliente(clienteId: string): Promise<Result<ProvidenciaDoClienteDto[], AppError>>;
  marcarNoCliente(clienteId: string, marca: MarcaComChave): Promise<Result<void, AppError>>;
}
