import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type {
  DelegavelDto,
  EventoDaLinhaDoTempoDto,
  FichaResumoDto,
  FiltroDeFichasDto,
} from "@/modules/fichas/application/dtos/ficha.dto";
import type { FichaRepository } from "@/modules/fichas/application/ports/out/ficha.repository";
import { Ficha, PASSOU_DO_PONTO_SEM_VOLTA } from "@/modules/fichas/domain/entities/ficha.entity";
import {
  delegavelRowSchema,
  eventoRowSchema,
  fichaRowSchema,
  resumoRowSchema,
  type passoRowSchema,
} from "@/modules/fichas/infra/dtos/ficha-row.dto";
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
import { MENSAGEM_DO_MOTIVO } from "@/shared/kernel/minimos-da-ficha";
import { err, ok, type Result } from "@/shared/kernel/result";

const LIMITE_DA_LISTA = 200;
const FORMATO_INESPERADO = "O formulário veio num formato inesperado.";
const MENSAGENS_DE_CHECK: Record<string, string> = {
  "faltam o nome, a data e o Regime": "Faltam nome, data e Regime.",
  "faltam campos obrigatórios": "Faltam campos obrigatórios para confirmar o formulário.",
  "informe o motivo": MENSAGEM_DO_MOTIVO,
  "delegado inválido": "Essa pessoa não pode confirmar este formulário.",
};

const MENSAGENS_DE_ESTADO: Record<string, string> = {
  "a Ficha passou do ponto sem volta": PASSOU_DO_PONTO_SEM_VOLTA,
  "a Ficha já tem pedido de cancelamento": "Este formulário já tem um pedido de cancelamento.",
  "a Ficha não tem pedido de cancelamento": "Este formulário não tem pedido de cancelamento.",
  "a Ficha tem pedido de cancelamento por decidir":
    "Decida o pedido de cancelamento antes de concluir.",
};

type ErroDoBanco = { code?: string; message: string };

function nomeDaEmpresa(passos: z.infer<typeof passoRowSchema>[]): string | null {
  const razaoSocial = passos.find((passo) => passo.passo === "empresa")?.dados.razaoSocial;
  const primeiro = Array.isArray(razaoSocial) ? razaoSocial[0] : null;
  return typeof primeiro === "string" && primeiro.trim() !== "" ? primeiro : null;
}

function erroDaEscrita(error: ErroDoBanco): AppError {
  return erroDoBanco(
    error.code,
    {
      [PG_SEM_PERMISSAO]: new ForbiddenError("Você não pode fazer isso no formulário."),
      [PG_NAO_ENCONTRADO]: new NotFoundError("Formulário não encontrado."),
      [PG_ESTADO_INVALIDO]: new ConflictError(
        MENSAGENS_DE_ESTADO[error.message] ?? "O estado do formulário não permite esta ação.",
      ),
      [PG_VIOLACAO_DE_CHECK]: new ValidationError(
        MENSAGENS_DE_CHECK[error.message] ?? "Os dados do passo não são válidos.",
      ),
    },
    "Não foi possível salvar o formulário. Tente novamente.",
  );
}

export class SupabaseFichaRepository implements FichaRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async criar(ficha: Ficha): Promise<Result<void, AppError>> {
    const { error } = await this.supabase.rpc("criar_ficha", {
      p_id: ficha.id,
      p_tipo: ficha.tipo.valor,
    });
    return error ? err(erroDaEscrita(error)) : ok(undefined);
  }

  async criarDeAlteracao(
    ficha: Ficha,
    clienteId: string,
    reativar = false,
  ): Promise<Result<void, AppError>> {
    const { error } = await this.supabase.rpc("criar_ficha_de_alteracao", {
      p_id: ficha.id,
      p_cliente_id: clienteId,
      p_reativar: reativar,
    });
    return error ? err(erroDaEscrita(error)) : ok(undefined);
  }

  async criarDeBaixa(ficha: Ficha, clienteId: string): Promise<Result<void, AppError>> {
    const { error } = await this.supabase.rpc("criar_ficha_de_baixa", {
      p_id: ficha.id,
      p_cliente_id: clienteId,
    });
    return error ? err(erroDaEscrita(error)) : ok(undefined);
  }

  async alteracaoEmConflito(fichaId: string): Promise<Result<boolean, AppError>> {
    const { data, error } = await this.supabase.rpc("ficha_de_alteracao_em_conflito", {
      p_ficha_id: fichaId,
    });
    if (error) return err(erroDaEscrita(error));
    return typeof data === "boolean"
      ? ok(data)
      : err(new ConsultaError("A conferência da alteração veio num formato inesperado."));
  }

  async buscarPorId(id: string): Promise<Result<Ficha | null, AppError>> {
    const { data, error } = await this.supabase
      .from("fichas")
      .select(
        "id, tipo, estado, verificada_em, criada_por, preenchida_por, delegado_id, com_o_prospect, prospect_nome, prospect_contato, cliente_id, ficha_passos(passo, dados), ficha_pedidos_de_cancelamento(pedido_por, justificativa, pedido_em, decisao)",
      )
      .eq("id", id)
      .maybeSingle();
    if (error) return err(new ConsultaError(`Erro ao buscar o formulário: ${error.message}`));
    if (!data) return ok(null);

    const lida = fichaRowSchema.safeParse(data);
    if (!lida.success) return err(new ConsultaError(FORMATO_INESPERADO));
    const linha = lida.data;
    const pontoSemVolta = await this.passouDoPontoSemVolta(linha.id, linha.estado);
    if (!pontoSemVolta.ok) return pontoSemVolta;
    const pedido = linha.ficha_pedidos_de_cancelamento.find((item) => item.decisao === "pendente");
    const passos = Object.fromEntries(linha.ficha_passos.map((p) => [p.passo, p.dados]));
    const ficha = Ficha.builder()
      .restaurar({
        id: linha.id,
        tipo: linha.tipo,
        estado: linha.estado,
        criadaPor: linha.criada_por,
        preenchidaPor: linha.preenchida_por,
        delegadoId: linha.delegado_id,
        comOProspect: linha.com_o_prospect,
        verificada: linha.verificada_em !== null,
        prospect:
          linha.prospect_nome === null
            ? null
            : { nome: linha.prospect_nome, contato: linha.prospect_contato ?? "" },
        clienteId: linha.cliente_id,
        pontoSemVolta: pontoSemVolta.value,
        pedidoDeCancelamento: pedido
          ? {
              pedidoPor: pedido.pedido_por,
              justificativa: pedido.justificativa,
              pedidoEm: pedido.pedido_em,
            }
          : null,
        passos,
      })
      .build();
    return ficha.ok ? ok(ficha.value) : err(ficha.error);
  }

  private async passouDoPontoSemVolta(
    fichaId: string,
    estado: string,
  ): Promise<Result<boolean, AppError>> {
    if (estado !== "confirmada") return ok(false);
    const { data, error } = await this.supabase.rpc("ficha_passou_do_ponto_sem_volta", {
      p_ficha_id: fichaId,
    });
    if (error) return err(new ConsultaError(`Erro ao ler o ponto sem volta: ${error.message}`));
    return typeof data === "boolean" ? ok(data) : err(new ConsultaError(FORMATO_INESPERADO));
  }

  async cancelar(fichaId: string, motivo: string): Promise<Result<void, AppError>> {
    return this.transitar("cancelar_ficha", { p_ficha_id: fichaId, p_motivo: motivo });
  }

  async pedirCancelamento(fichaId: string, justificativa: string): Promise<Result<void, AppError>> {
    return this.transitar("pedir_cancelamento_da_ficha", {
      p_ficha_id: fichaId,
      p_justificativa: justificativa,
    });
  }

  async decidirCancelamento(
    fichaId: string,
    anuir: boolean,
    motivo: string | null,
  ): Promise<Result<void, AppError>> {
    const { error } = await this.supabase.rpc("decidir_cancelamento_da_ficha", {
      p_ficha_id: fichaId,
      p_anuir: anuir,
      p_motivo: motivo,
    });
    return error ? err(erroDaEscrita(error)) : ok(undefined);
  }

  async salvarPasso(
    fichaId: string,
    passo: string,
    dados: Record<string, unknown>,
  ): Promise<Result<void, AppError>> {
    const { error } = await this.supabase.rpc("salvar_passo_da_ficha", {
      p_ficha_id: fichaId,
      p_passo: passo,
      p_dados: dados,
    });
    return error ? err(erroDaEscrita(error)) : ok(undefined);
  }

  async enviar(fichaId: string): Promise<Result<void, AppError>> {
    const { error } = await this.supabase.rpc("enviar_ficha", { p_ficha_id: fichaId });
    return error ? err(erroDaEscrita(error)) : ok(undefined);
  }

  async confirmar(fichaId: string): Promise<Result<void, AppError>> {
    return this.transitar("confirmar_ficha", { p_ficha_id: fichaId });
  }

  async verificar(fichaId: string): Promise<Result<void, AppError>> {
    return this.transitar("verificar_ficha", { p_ficha_id: fichaId });
  }

  async devolver(fichaId: string, motivo: string): Promise<Result<void, AppError>> {
    return this.transitar("devolver_ficha", { p_ficha_id: fichaId, p_motivo: motivo });
  }

  async delegar(fichaId: string, liderId: string): Promise<Result<void, AppError>> {
    return this.transitar("delegar_ficha", { p_ficha_id: fichaId, p_lider_id: liderId });
  }

  async revogarDelegacao(fichaId: string): Promise<Result<void, AppError>> {
    return this.transitar("revogar_delegacao_da_ficha", { p_ficha_id: fichaId });
  }

  async delegaveis(fichaId: string): Promise<Result<DelegavelDto[], AppError>> {
    const { data, error } = await this.supabase.rpc("lideres_para_delegacao", {
      p_ficha_id: fichaId,
    });
    if (error) return err(new ConsultaError(`Erro ao listar os delegados: ${error.message}`));
    const lidos = z.array(delegavelRowSchema).safeParse(data);
    return lidos.success ? ok(lidos.data) : err(new ConsultaError(FORMATO_INESPERADO));
  }

  private async transitar(
    funcao: string,
    argumentos: Record<string, string>,
  ): Promise<Result<void, AppError>> {
    const { error } = await this.supabase.rpc(funcao, argumentos);
    return error ? err(erroDaEscrita(error)) : ok(undefined);
  }

  async listar(filtro: FiltroDeFichasDto): Promise<Result<FichaResumoDto[], AppError>> {
    const colunas =
      "id, tipo, estado, verificada_em, criada_em, atualizada_em, ficha_passos(passo, dados)";
    let consulta = this.supabase
      .from("fichas")
      .select(
        filtro.comPedidoDeCancelamento
          ? `${colunas}, ficha_pedidos_de_cancelamento!inner(decisao)`
          : colunas,
      )
      .eq("ficha_passos.passo", "empresa")
      .order("criada_em", { ascending: false })
      .limit(LIMITE_DA_LISTA);
    if (filtro.tipo) consulta = consulta.eq("tipo", filtro.tipo);
    if (filtro.estado) consulta = consulta.eq("estado", filtro.estado);
    if (filtro.comPedidoDeCancelamento) {
      consulta = consulta.eq("ficha_pedidos_de_cancelamento.decisao", "pendente");
    }

    const { data, error } = await consulta;
    if (error) return err(new ConsultaError(`Erro ao listar os formulários: ${error.message}`));
    const lidas = z.array(resumoRowSchema).safeParse(data);
    if (!lidas.success) return err(new ConsultaError(FORMATO_INESPERADO));
    return ok(
      lidas.data.map((linha) => ({
        id: linha.id,
        tipo: linha.tipo,
        estado: linha.estado,
        verificada: linha.verificada_em !== null,
        nome: nomeDaEmpresa(linha.ficha_passos),
        criadaEm: linha.criada_em,
        atualizadaEm: linha.atualizada_em,
      })),
    );
  }

  async linhaDoTempo(fichaId: string): Promise<Result<EventoDaLinhaDoTempoDto[], AppError>> {
    const { data, error } = await this.supabase
      .from("ficha_linha_do_tempo")
      .select("id, evento, ator_nome, motivo, envolvido_nome, criado_em")
      .eq("ficha_id", fichaId)
      .order("criado_em", { ascending: true });
    if (error) return err(new ConsultaError(`Erro ao ler a linha do tempo: ${error.message}`));
    const lidos = z.array(eventoRowSchema).safeParse(data);
    if (!lidos.success) return err(new ConsultaError(FORMATO_INESPERADO));
    return ok(
      lidos.data.map((linha) => ({
        id: linha.id,
        evento: linha.evento,
        atorNome: linha.ator_nome,
        motivo: linha.motivo,
        envolvidoNome: linha.envolvido_nome,
        criadoEm: linha.criado_em,
      })),
    );
  }
}
