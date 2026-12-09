import { usuarioParaMatriz } from "@/modules/usuarios/application/mappers/usuario-para-matriz.mapper";
import type {
  ContarTrabalhoDaPessoaInput,
  ContarTrabalhoDaPessoaPort,
} from "@/modules/usuarios/application/ports/in/contar-trabalho-da-pessoa.provider";
import type {
  DesativacaoPort,
  TrabalhoDaPessoa,
} from "@/modules/usuarios/application/ports/out/desativacao.provider";
import type { SessaoPort } from "@/modules/usuarios/application/ports/out/sessao.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import { carregarAlvoDaMatriz } from "@/modules/usuarios/application/services/carregar-alvo-da-matriz.service";
import { carregarAtor } from "@/modules/usuarios/application/services/carregar-ator.service";
import { motivoDaRecusa } from "@/modules/usuarios/domain/services/matriz-de-pessoas.service";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, type Result } from "@/shared/kernel/result";

export class ContarTrabalhoDaPessoa implements ContarTrabalhoDaPessoaPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly usuarios: UsuarioRepository,
    private readonly desativacao: DesativacaoPort,
  ) {}

  async execute({
    usuarioId,
  }: ContarTrabalhoDaPessoaInput): Promise<Result<TrabalhoDaPessoa, AppError>> {
    const ator = await carregarAtor(this.sessao, this.usuarios);
    if (!ator.ok) return ator;
    const alvo = await carregarAlvoDaMatriz(this.usuarios, usuarioId);
    if (!alvo.ok) return alvo;
    if (!alvo.value) return err(new ValidationError("Usuário não encontrado."));

    const { naMatriz } = alvo.value;
    const motivo = motivoDaRecusa(usuarioParaMatriz(ator.value), "desativar", naMatriz);
    if (motivo) return err(new ForbiddenError(motivo));

    return this.desativacao.contarTrabalho(alvo.value.alvo.id);
  }
}
