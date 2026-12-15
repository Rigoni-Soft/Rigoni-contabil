import { ValidationError } from "@/shared/errors/validation.error";
import {
  CATEGORIA_OUTROS,
  ehCategoriaDoSocio,
  TAMANHO_MAXIMO_DO_ROTULO,
} from "@/shared/kernel/documentos-da-ficha";
import { err, ok, type Result } from "@/shared/kernel/result";

const TAMANHO_MAXIMO_DA_REFERENCIA_DO_SOCIO = 64;

type Identificacao = { socioRef: string | null; rotulo: string | null };

export function identificarDocumento(
  categoria: string,
  socioRef: string | undefined,
  rotulo: string | undefined,
): Result<Identificacao, ValidationError> {
  if (ehCategoriaDoSocio(categoria)) return identificarDoSocio(socioRef?.trim() ?? "");
  if (categoria === CATEGORIA_OUTROS) return identificarOutros(rotulo?.trim() ?? "");
  return ok({ socioRef: null, rotulo: null });
}

function identificarDoSocio(socio: string): Result<Identificacao, ValidationError> {
  if (socio === "" || socio.length > TAMANHO_MAXIMO_DA_REFERENCIA_DO_SOCIO) {
    return err(new ValidationError("Informe de qual sócio é o documento."));
  }
  return ok({ socioRef: socio, rotulo: null });
}

function identificarOutros(rotulo: string): Result<Identificacao, ValidationError> {
  if (rotulo === "" || rotulo.length > TAMANHO_MAXIMO_DO_ROTULO) {
    return err(new ValidationError("Dê um nome ao documento (até 80 caracteres)."));
  }
  return ok({ socioRef: null, rotulo });
}
