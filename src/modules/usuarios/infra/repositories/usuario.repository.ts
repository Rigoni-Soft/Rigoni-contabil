import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { NomesDeAtoresRepository } from "@/modules/usuarios/application/ports/out/nomes-de-atores.repository";
import type { RegistroDeErrosPort } from "@/modules/usuarios/application/ports/out/registro-de-erros.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import type { Usuario, UsuarioId } from "@/modules/usuarios/domain/entities/usuario.entity";
import type { Setor } from "@/modules/usuarios/domain/value-objects/setor.vo";
import {
  nomeDePerfilRowSchema,
  perfilRowSchema,
} from "@/modules/usuarios/infra/dtos/perfil-row.dto";
import { ConsoleRegistroDeErrosGateway } from "@/modules/usuarios/infra/gateways/console-registro-de-erros.gateway";
import { perfilParaUsuario } from "@/modules/usuarios/infra/mappers/perfil-para-usuario.mapper";
import type { AppError } from "@/shared/errors/app.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const FILTRO_DESATIVADO_COM_PENDENCIA = "banido_em.is.null,avatar_atualizado_em.not.is.null";

export class SupabaseUsuarioRepository implements UsuarioRepository, NomesDeAtoresRepository {
  constructor(
    private readonly supabase: SupabaseClient,
    private readonly erros: RegistroDeErrosPort = new ConsoleRegistroDeErrosGateway(),
  ) {}

  async buscarPorId(id: UsuarioId): Promise<Result<Usuario | null, AppError>> {
    const { data, error } = await this.supabase
      .from("perfis")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      const mensagem = `Falha ao buscar perfil (id=${id}): ${error.message}`;
      this.erros.registrar(mensagem);
      return err(new PersistenciaError(mensagem));
    }
    if (!data) return ok(null);

    return this.paraUsuario(data);
  }

  async listarAtivos(): Promise<Result<Usuario[], AppError>> {
    const { data, error } = await this.supabase
      .from("perfis")
      .select("*")
      .is("desativado_em", null)
      .order("nome");
    if (error) {
      this.erros.registrar(`Falha ao listar perfis: ${error.message}`);
      return err(new PersistenciaError("Falha ao listar usuários."));
    }

    return this.paraUsuarios(data);
  }

  async listarComDesativacaoPendente(): Promise<Result<Usuario[], AppError>> {
    const { data, error } = await this.supabase
      .from("perfis")
      .select("*")
      .not("desativado_em", "is", null)
      .or(FILTRO_DESATIVADO_COM_PENDENCIA)
      .order("nome");
    if (error) {
      this.erros.registrar(`Falha ao listar desativações pendentes: ${error.message}`);
      return err(new PersistenciaError("Falha ao listar usuários."));
    }
    return this.paraUsuarios(data);
  }

  async listarNomesPorIds(ids: readonly string[]): Promise<Result<Map<string, string>, AppError>> {
    if (ids.length === 0) return ok(new Map());
    const { data, error } = await this.supabase
      .from("perfis")
      .select("id, nome")
      .in("id", [...ids]);
    if (error) {
      this.erros.registrar(`Falha ao ler nomes de perfis: ${error.message}`);
      return err(new PersistenciaError("Falha ao ler o nome dos usuários."));
    }
    const linhas = z.array(nomeDePerfilRowSchema).safeParse(data);
    if (!linhas.success) {
      this.erros.registrar(`Nomes de perfis em formato inesperado: ${linhas.error.message}`);
      return err(new PersistenciaError("Falha ao ler o nome dos usuários."));
    }
    return ok(new Map(linhas.data.map(({ id, nome }) => [id, nome])));
  }

  private paraUsuarios(rows: unknown[]): Result<Usuario[], AppError> {
    const usuarios: Usuario[] = [];
    for (const row of rows) {
      const usuario = this.paraUsuario(row);
      if (!usuario.ok) return err(new PersistenciaError("Falha ao listar usuários."));
      usuarios.push(usuario.value);
    }
    return ok(usuarios);
  }

  async buscarLiderAtivoDoSetor(setor: Setor): Promise<Result<Usuario | null, AppError>> {
    const { data, error } = await this.supabase
      .from("perfis")
      .select("*")
      .eq("setor", setor.slug)
      .eq("papel", "lider_setor")
      .is("desativado_em", null)
      .maybeSingle();
    if (error) {
      this.erros.registrar(`Falha ao buscar líder do setor ${setor.slug}: ${error.message}`);
      return err(new PersistenciaError("Falha ao verificar o líder do setor."));
    }
    return data ? this.paraUsuario(data) : ok(null);
  }

  private paraUsuario(data: unknown): Result<Usuario, AppError> {
    const row = perfilRowSchema.parse(data);
    const resultado = perfilParaUsuario(row);
    if (!resultado.ok) {
      const mensagem = `Perfil salvo com dados inválidos (id=${row.id}): ${resultado.error.message}`;
      this.erros.registrar(mensagem);
      return err(new PersistenciaError(mensagem));
    }
    return ok(resultado.value);
  }

  async criar(usuario: Usuario): Promise<Result<void, AppError>> {
    const { error } = await this.supabase.from("perfis").insert({
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      papel: usuario.papel.valor,
      setor: usuario.setor.slug,
    });

    if (error) return err(new PersistenciaError(`Falha ao salvar perfil: ${error.message}`));
    return ok(undefined);
  }
}
