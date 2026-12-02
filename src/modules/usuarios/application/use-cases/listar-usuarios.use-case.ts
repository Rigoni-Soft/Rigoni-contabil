import type { UsuarioListadoDto } from "@/modules/usuarios/application/dtos/usuario.dto";
import { usuarioParaDto } from "@/modules/usuarios/application/mappers/usuario-para-dto.mapper";
import { usuarioParaMatriz } from "@/modules/usuarios/application/mappers/usuario-para-matriz.mapper";
import type { ListarUsuariosPort } from "@/modules/usuarios/application/ports/in/listar-usuarios.provider";
import type { SessaoPort } from "@/modules/usuarios/application/ports/out/sessao.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import { carregarAtor } from "@/modules/usuarios/application/use-cases/carregar-ator.use-case";
import {
  acoesPermitidas,
  ehUltimoDoAdm,
  podeListarPessoas,
} from "@/modules/usuarios/domain/services/matriz-de-pessoas.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, ok, type Result } from "@/shared/kernel/result";

export class ListarUsuarios implements ListarUsuariosPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly usuarios: UsuarioRepository,
  ) {}

  async execute(): Promise<Result<UsuarioListadoDto[], AppError>> {
    const ator = await carregarAtor(this.sessao, this.usuarios);
    if (!ator.ok) return ator;
    const quemAge = usuarioParaMatriz(ator.value);
    if (!podeListarPessoas(quemAge)) return err(new ForbiddenError("Só Admin lista usuários."));

    const ativos = await this.usuarios.listarAtivos();
    if (!ativos.ok) return ativos;
    const pendentes = await this.usuarios.listarComDesativacaoPendente();
    if (!pendentes.ok) return pendentes;
    const pessoasAtivas = ativos.value.map(usuarioParaMatriz);
    return ok(
      [...ativos.value, ...pendentes.value].map((usuario) => ({
        ...usuarioParaDto(usuario),
        acoes: acoesPermitidas(quemAge, {
          ...usuarioParaMatriz(usuario),
          ultimoDoAdm: ehUltimoDoAdm(usuario.id, pessoasAtivas),
        }),
      })),
    );
  }
}
