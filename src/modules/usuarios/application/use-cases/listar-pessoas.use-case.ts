import type { PessoaListadaDto } from "@/modules/usuarios/application/dtos/usuario.dto";
import { usuarioParaDto } from "@/modules/usuarios/application/mappers/usuario-para-dto.mapper";
import {
  alvoDaMatriz,
  usuarioParaMatriz,
} from "@/modules/usuarios/application/mappers/usuario-para-matriz.mapper";
import type {
  ListarPessoasInput,
  ListarPessoasPort,
} from "@/modules/usuarios/application/ports/in/listar-pessoas.provider";
import type { SessaoPort } from "@/modules/usuarios/application/ports/out/sessao.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import { carregarAtor } from "@/modules/usuarios/application/services/carregar-ator.service";
import type { Usuario } from "@/modules/usuarios/domain/entities/usuario.entity";
import {
  acoesPermitidas,
  podeListarPessoas,
} from "@/modules/usuarios/domain/services/matriz-de-pessoas.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { padroesDaBusca } from "@/shared/kernel/busca";
import { err, ok, type Result } from "@/shared/kernel/result";

function passaNoFiltro(usuario: Usuario, { setor, situacao }: ListarPessoasInput): boolean {
  if (setor && usuario.setor.slug !== setor) return false;
  return !situacao || usuario.estaDesativado() === (situacao === "desativado");
}

export class ListarPessoas implements ListarPessoasPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly usuarios: UsuarioRepository,
  ) {}

  async execute(filtro: ListarPessoasInput): Promise<Result<PessoaListadaDto[], AppError>> {
    const ator = await carregarAtor(this.sessao, this.usuarios);
    if (!ator.ok) return ator;
    const quemAge = usuarioParaMatriz(ator.value);
    if (!podeListarPessoas(quemAge)) {
      return err(new ForbiddenError("Só o setor Administrativo lista as pessoas."));
    }

    const ativos = await this.usuarios.listarAtivos();
    if (!ativos.ok) return ativos;
    const encontradas = await this.usuarios.listarPessoas(padroesDaBusca(filtro.termo ?? ""));
    if (!encontradas.ok) return encontradas;

    return ok(
      encontradas.value
        .filter((usuario) => passaNoFiltro(usuario, filtro))
        .map((usuario) => ({
          ...usuarioParaDto(usuario),
          desativado: usuario.estaDesativado(),
          acoes: acoesPermitidas(quemAge, alvoDaMatriz(usuario, ativos.value)),
        })),
    );
  }
}
