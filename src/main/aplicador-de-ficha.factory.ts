import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  AplicadorDeFichaNoClientePort,
  FichaConcluidaDto,
} from "@/modules/fichas/application/ports/out/aplicador-de-ficha-no-cliente.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const PG_SEM_PERMISSAO = "42501";
const PG_ESTADO_INVALIDO = "55000";
const PG_VIOLACAO_DE_CHECK = "23514";
const PG_VIOLACAO_DE_UNICIDADE = "23505";
const PG_PARAMETRO_INVALIDO = "22023";
const ONDE_O_CNPJ_ESTA = /^(cliente|ficha):([0-9a-f-]{36})$/;

type ErroDoBanco = { code?: string; message: string; details?: string | null };

function cnpjEmUso(onde: string, id: string): ValidationError {
  return onde === "cliente"
    ? new ValidationError("Já existe um Cliente com este CNPJ.", { clienteId: [id] })
    : new ValidationError("Já existe uma Ficha em andamento com este CNPJ.", { fichaId: [id] });
}

function erroDaConclusao(error: ErroDoBanco): AppError {
  if (error.code === PG_SEM_PERMISSAO) return new ForbiddenError("Só o Societário conclui.");
  if (error.code === PG_ESTADO_INVALIDO) {
    return new ConflictError("O estado da Ficha não permite concluir.");
  }
  if (error.code === PG_VIOLACAO_DE_UNICIDADE) {
    const achado = ONDE_O_CNPJ_ESTA.exec(error.details ?? "");
    if (achado) return cnpjEmUso(achado[1], achado[2]);
    if (error.message.includes("clientes_cnpj_key")) {
      return new ValidationError("Já existe um Cliente com este CNPJ.");
    }
    return new ValidationError("Há contatos com o mesmo WhatsApp ou e-mail na Ficha.");
  }
  if (error.code === PG_PARAMETRO_INVALIDO) {
    return new ValidationError("Um contato da Ficha está com o WhatsApp sem DDD.");
  }
  if (error.code === PG_VIOLACAO_DE_CHECK) {
    return new ValidationError("Há dados na Ficha que o cadastro do Cliente não aceita.");
  }
  return new PersistenciaError("Não foi possível concluir a Ficha. Tente novamente.");
}

export class AplicadorDeFichaNoClienteSupabase implements AplicadorDeFichaNoClientePort {
  constructor(private readonly supabase: SupabaseClient) {}

  async aplicar(ficha: FichaConcluidaDto): Promise<Result<{ clienteId: string }, AppError>> {
    if (ficha.tipo !== "abertura") {
      return err(new ConflictError("Este tipo de Ficha ainda não se conclui."));
    }
    const { data, error } = await this.supabase.rpc("concluir_ficha_de_abertura", {
      p_ficha_id: ficha.fichaId,
      p_cnpj: ficha.cnpj,
    });
    if (error) return err(erroDaConclusao(error));
    return typeof data === "string"
      ? ok({ clienteId: data })
      : err(new PersistenciaError("A conclusão voltou num formato inesperado."));
  }
}
