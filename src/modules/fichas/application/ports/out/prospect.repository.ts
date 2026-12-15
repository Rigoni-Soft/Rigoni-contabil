import type { DocumentoDoProspectDto } from "@/modules/fichas/application/dtos/prospect.dto";
import type { NovoDocumentoDaFicha } from "@/modules/fichas/application/ports/out/documento-da-ficha.repository";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type FichaPeloTokenDto = {
  fichaId: string;
  tipo: string;
  estado: string;
  expiraEm: string;
  revogadoEm: string | null;
  aceitou: boolean;
  nome: string | null;
  contato: string | null;
  passos: Record<string, Record<string, unknown>>;
  documentos: DocumentoDoProspectDto[];
};

export interface ProspectRepository {
  abrir(tokenHash: string): Promise<Result<FichaPeloTokenDto | null, AppError>>;
  consumir(
    tokenHash: string,
    tipo: "escrita" | "upload",
    maximo: number,
  ): Promise<Result<boolean, AppError>>;
  aceitar(tokenHash: string, versaoDoTexto: string): Promise<Result<void, AppError>>;
  identificar(tokenHash: string, nome: string, contato: string): Promise<Result<void, AppError>>;
  salvarPasso(
    tokenHash: string,
    passo: string,
    dados: Record<string, unknown>,
    /** Atividades como a app as leu; o banco recusa a escrita se mudaram desde então. */
    esperado?: unknown[],
  ): Promise<Result<void, AppError>>;
  registrarDocumento(
    tokenHash: string,
    documento: Omit<NovoDocumentoDaFicha, "fichaId">,
  ): Promise<Result<{ versao: number }, AppError>>;
  enviar(tokenHash: string): Promise<Result<void, AppError>>;
  cancelarAbandonadas(): Promise<Result<number, AppError>>;
}
