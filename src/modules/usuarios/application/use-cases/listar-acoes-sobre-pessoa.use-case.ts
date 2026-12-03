import type { AcaoSobrePessoaDto } from "@/modules/usuarios/application/dtos/usuario.dto";
import { usuarioParaMatriz } from "@/modules/usuarios/application/mappers/usuario-para-matriz.mapper";
import type { ListarAcoesSobrePessoaPort } from "@/modules/usuarios/application/ports/in/listar-acoes-sobre-pessoa.provider";
import type { SessaoPort } from "@/modules/usuarios/application/ports/out/sessao.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import { carregarAlvoDaMatriz } from "@/modules/usuarios/application/services/carregar-alvo-da-matriz.service";
import { carregarAtor } from "@/modules/usuarios/application/services/carregar-ator.service";
import { acoesPermitidas } from "@/modules/usuarios/domain/services/matriz-de-pessoas.service";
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
    const alvo = await carregarAlvoDaMatriz(this.usuarios, usuarioId);
    if (!alvo.ok) return alvo;
    if (!alvo.value) return err(new ValidationError("Usuário não encontrado."));

    return ok(acoesPermitidas(usuarioParaMatriz(ator.value), alvo.value.naMatriz));
  }
}
