import type { SupabaseClient } from "@supabase/supabase-js";

import type { DadosDoClienteDaFicha } from "@/modules/clientes/application/dtos/dados-do-cliente-da-ficha.dto";
import type {
  ClienteDaFichaRepository,
  OrigemDoClienteDto,
} from "@/modules/clientes/application/ports/out/cliente-da-ficha.repository";
import type { AppError } from "@/shared/errors/app.error";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { ResultadoIncertoError } from "@/shared/errors/resultado-incerto.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const PG_SEM_PERMISSAO = "42501";
const PG_ESTADO_INVALIDO = "55000";
const PG_VIOLACAO_DE_CHECK = "23514";
const PG_VIOLACAO_DE_UNICIDADE = "23505";
const PG_PARAMETRO_INVALIDO = "22023";
const FICHA_MUDOU_DESDE_A_LEITURA = "PT409";
const ONDE_O_CNPJ_ESTA = /^(cliente|ficha):([0-9a-f-]{36})$/;

type ErroDoBanco = { code?: string; message: string; details?: string | null };

const semDesfechoConhecido = (status: number) => status === 0 || status >= 502;

function cnpjEmUso(onde: string, id: string): ValidationError {
  return onde === "cliente"
    ? new ValidationError("Já existe um Cliente com este CNPJ.", { clienteId: [id] })
    : new ValidationError("Já existe um formulário em andamento com este CNPJ.", { fichaId: [id] });
}

function erroDaGravacao(error: ErroDoBanco, status: number): AppError {
  if (error.code === PG_SEM_PERMISSAO) return new ForbiddenError("Só o Societário conclui.");
  if (error.code === PG_ESTADO_INVALIDO) {
    return new ConflictError("O estado do formulário não permite concluir.");
  }
  if (error.code === FICHA_MUDOU_DESDE_A_LEITURA && error.message.includes("Cliente mudou")) {
    return new ConflictError(
      "O Cliente mudou desde que o formulário foi aberto. Confira a diferença e abra uma nova Ficha de alteração.",
    );
  }
  if (error.code === FICHA_MUDOU_DESDE_A_LEITURA) {
    return new ConflictError(
      "O formulário mudou enquanto era concluído. Recarregue a página, confira e conclua de novo.",
    );
  }
  if (error.code === PG_VIOLACAO_DE_UNICIDADE) {
    const achado = ONDE_O_CNPJ_ESTA.exec(error.details ?? "");
    if (achado) return cnpjEmUso(achado[1], achado[2]);
    if (error.message.includes("clientes_cnpj_key")) {
      return new ValidationError("Já existe um Cliente com este CNPJ.");
    }
    return new ValidationError("Há contatos com o mesmo WhatsApp ou e-mail no formulário.");
  }
  if (error.code === PG_PARAMETRO_INVALIDO) {
    return new ValidationError("Um contato do formulário está com o WhatsApp sem DDD.");
  }
  if (error.code === PG_VIOLACAO_DE_CHECK && error.message === "faltam providências obrigatórias") {
    return new ValidationError(
      `Faltam providências obrigatórias: ${error.details ?? "confira a lista"}.`,
    );
  }
  if (error.code === PG_VIOLACAO_DE_CHECK) {
    return new ValidationError("Há dados no formulário que o cadastro do Cliente não aceita.");
  }
  if (semDesfechoConhecido(status)) {
    return new ResultadoIncertoError("Não foi possível confirmar o cadastro do Cliente.");
  }
  return new PersistenciaError("Não foi possível concluir o formulário. Tente novamente.");
}

export class SupabaseClienteDaFichaRepository implements ClienteDaFichaRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async gravar(
    id: string,
    dados: DadosDoClienteDaFicha,
    origem: OrigemDoClienteDto,
  ): Promise<Result<void, AppError>> {
    const { error, status } = await this.supabase.rpc("concluir_ficha_de_abertura", {
      p_ficha_id: origem.fichaId,
      p_ator_id: origem.atorId,
      p_cliente_id: id,
      p_dados: dados,
      p_passos: origem.passosLidos,
    });
    return error ? err(erroDaGravacao(error, status)) : ok(undefined);
  }

  async alterar(
    dados: DadosDoClienteDaFicha,
    origem: OrigemDoClienteDto,
  ): Promise<Result<void, AppError>> {
    const { error, status } = await this.supabase.rpc("concluir_ficha_de_alteracao", {
      p_ficha_id: origem.fichaId,
      p_ator_id: origem.atorId,
      p_dados: dados,
      p_passos: origem.passosLidos,
    });
    return error ? err(erroDaGravacao(error, status)) : ok(undefined);
  }

  async baixar(cnpj: string, origem: OrigemDoClienteDto): Promise<Result<void, AppError>> {
    const { error, status } = await this.supabase.rpc("concluir_ficha_de_baixa", {
      p_ficha_id: origem.fichaId,
      p_ator_id: origem.atorId,
      p_dados: { cnpj },
      p_passos: origem.passosLidos,
    });
    return error ? err(erroDaGravacao(error, status)) : ok(undefined);
  }
}
