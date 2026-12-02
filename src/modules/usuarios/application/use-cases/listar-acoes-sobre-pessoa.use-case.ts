import { usuarioParaMatriz } from "@/modules/usuarios/application/mappers/usuario-para-matriz.mapper";
import type {
  AcaoSobrePessoaDto,
  ListarAcoesSobrePessoaPort,
} from "@/modules/usuarios/application/ports/in/listar-acoes-sobre-pessoa.provider";
import type { SessaoPort } from "@/modules/usuarios/application/ports/out/sessao.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import { carregarAtor } from "@/modules/usuarios/application/use-cases/carregar-ator.use-case";
import type { UsuarioId } from "@/modules/usuarios/domain/entities/usuario.entity";
import {
  acoesPermitidas,
  ehUltimoDoAdm,
} from "@/modules/usuarios/domain/services/matriz-de-pessoas.service";
import type { AppError } from "@/shared/errors/app.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

export class ListarAcoesSobrePessoa implements ListarAcoesSobrePessoaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly usuarios: UsuarioRepository,
  ) {}

  async execute({
    usuarioId,
  }: {
    usuarioId: string;
  }): Promise<Result<AcaoSobrePessoaDto[], AppError>> {
    const ator = await carregarAtor(this.sessao, this.usuarios);
    if (!ator.ok) return ator;
    const alvo = await this.usuarios.buscarPorId(usuarioId as UsuarioId);
    if (!alvo.ok) return alvo;
    if (!alvo.value) return err(new ValidationError("Usuário não encontrado."));
    const ativos = await this.usuarios.listarAtivos();
    if (!ativos.ok) return ativos;

    return ok(
      acoesPermitidas(usuarioParaMatriz(ator.value), {
        ...usuarioParaMatriz(alvo.value),
        ultimoDoAdm: ehUltimoDoAdm(alvo.value.id, ativos.value.map(usuarioParaMatriz)),
      }),
    );
  }
}
