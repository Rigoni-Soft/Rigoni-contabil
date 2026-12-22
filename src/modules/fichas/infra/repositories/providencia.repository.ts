import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { ProvidenciaDoClienteDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type {
  ProvidenciaRepository,
  ProvidenciasLidasDaFicha,
} from "@/modules/fichas/application/ports/out/providencia.repository";
import type { MarcaComChave } from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import {
  providenciaDoClienteRowSchema,
  providenciasDaFichaRowSchema,
} from "@/modules/fichas/infra/dtos/providencia-row.dto";
import {
  erroDoBanco,
  PG_ESTADO_INVALIDO,
  PG_NAO_ENCONTRADO,
  PG_SEM_PERMISSAO,
  PG_VIOLACAO_DE_CHECK,
} from "@/modules/fichas/infra/mappers/erro-do-banco.mapper";
import type { AppError } from "@/shared/errors/app.error";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const FORMATO_INESPERADO = "As providências vieram num formato inesperado.";

function erroDaMarcacao(codigo: string | undefined): AppError {
  return erroDoBanco(
    codigo,
    {
      [PG_SEM_PERMISSAO]: new ForbiddenError("Só o Societário marca providências."),
      [PG_NAO_ENCONTRADO]: new NotFoundError("Providência não encontrada."),
      [PG_ESTADO_INVALIDO]: new ConflictError("O formulário não aceita mais providências."),
      [PG_VIOLACAO_DE_CHECK]: new ValidationError("Os dados da providência não são válidos."),
    },
    "Não foi possível salvar a providência. Tente novamente.",
  );
}

export class SupabaseProvidenciaRepository implements ProvidenciaRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async lerDaFicha(fichaId: string): Promise<Result<ProvidenciasLidasDaFicha, AppError>> {
    const { data, error } = await this.supabase
      .from("fichas")
      .select(
        "catalogo_de_providencias, regime_anterior, ficha_providencias(chave, estado, data, observacao, valor, setor_do_acesso, responsavel, marcado_em)",
      )
      .eq("id", fichaId)
      .maybeSingle();
    if (error) return err(new ConsultaError(`Erro ao ler as providências: ${error.message}`));
    if (!data) return err(new NotFoundError("Formulário não encontrado."));

    const lida = providenciasDaFichaRowSchema.safeParse(data);
    if (!lida.success) return err(new ConsultaError(FORMATO_INESPERADO));
    return ok({
      catalogo: lida.data.catalogo_de_providencias ?? [],
      regimeAnterior: lida.data.regime_anterior,
      registros: lida.data.ficha_providencias.map((linha) => ({
        chave: linha.chave,
        estado: linha.estado,
        data: linha.data,
        observacao: linha.observacao,
        valor: linha.valor,
        setorDoAcesso: linha.setor_do_acesso,
        responsavel: linha.responsavel,
        marcadoEm: linha.marcado_em,
      })),
    });
  }

  async marcarNaFicha(fichaId: string, marca: MarcaComChave): Promise<Result<void, AppError>> {
    const { error } = await this.supabase.rpc("marcar_providencia_da_ficha", {
      p_ficha_id: fichaId,
      p_chave: marca.chave,
      p_estado: marca.estado,
      p_data: marca.data,
      p_observacao: marca.observacao,
      p_valor: marca.valor,
      p_setor_do_acesso: marca.setorDoAcesso,
      p_responsavel: marca.responsavel,
    });
    return error ? err(erroDaMarcacao(error.code)) : ok(undefined);
  }

  async listarDoCliente(clienteId: string): Promise<Result<ProvidenciaDoClienteDto[], AppError>> {
    const { data, error } = await this.supabase
      .from("cliente_providencias")
      .select(
        "chave, nome, estado, data, observacao, valor, valor_tipo, documento, acesso_a_portal, setor_do_acesso, responsavel, marcado_em",
      )
      .eq("cliente_id", clienteId)
      .order("chave");
    if (error) return err(new ConsultaError(`Erro ao ler as providências: ${error.message}`));

    const lidas = z.array(providenciaDoClienteRowSchema).safeParse(data);
    if (!lidas.success) return err(new ConsultaError(FORMATO_INESPERADO));
    return ok(
      lidas.data.map((linha) => ({
        chave: linha.chave,
        nome: linha.nome,
        estado: linha.estado,
        data: linha.data,
        observacao: linha.observacao,
        valor: linha.valor,
        tipoDeValor: linha.valor_tipo,
        documento: linha.documento,
        acessoAPortal: linha.acesso_a_portal,
        setorDoAcesso: linha.setor_do_acesso,
        responsavel: linha.responsavel,
        marcadoEm: linha.marcado_em,
      })),
    );
  }

  async marcarNoCliente(clienteId: string, marca: MarcaComChave): Promise<Result<void, AppError>> {
    const { error } = await this.supabase.rpc("marcar_providencia_do_cliente", {
      p_cliente_id: clienteId,
      p_chave: marca.chave,
      p_estado: marca.estado,
      p_data: marca.data,
      p_observacao: marca.observacao,
      p_valor: marca.valor,
      p_setor_do_acesso: marca.setorDoAcesso,
      p_responsavel: marca.responsavel,
    });
    return error ? err(erroDaMarcacao(error.code)) : ok(undefined);
  }
}
