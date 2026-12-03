import type {
  AlterarPapelUsuarioInput,
  AlterarPapelUsuarioPort,
} from "@/modules/usuarios/application/ports/in/alterar-papel-usuario.provider";
import {
  ORIENTACAO_SETOR_COM_LIDER,
  type AlteracaoPapelPort,
} from "@/modules/usuarios/application/ports/out/alteracao-papel.provider";
import type { AuditoriaPort } from "@/modules/usuarios/application/ports/out/auditoria.provider";
import type { RegistroDeErrosPort } from "@/modules/usuarios/application/ports/out/registro-de-erros.provider";
import type { SessaoPort } from "@/modules/usuarios/application/ports/out/sessao.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import {
  autorizarSobrePessoa,
  recusarAlvoNaoEncontrado,
} from "@/modules/usuarios/application/use-cases/autorizar-sobre-pessoa.use-case";
import { carregarAtor } from "@/modules/usuarios/application/use-cases/carregar-ator.use-case";
import type { UsuarioId } from "@/modules/usuarios/domain/entities/usuario.entity";
import type { AppError } from "@/shared/errors/app.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, type Result } from "@/shared/kernel/result";

export class AlterarPapelUsuario implements AlterarPapelUsuarioPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly usuarios: UsuarioRepository,
    private readonly alteracao: AlteracaoPapelPort,
    private readonly auditoria: AuditoriaPort,
    private readonly erros: RegistroDeErrosPort,
  ) {}

  async execute({ usuarioId, papel }: AlterarPapelUsuarioInput): Promise<Result<void, AppError>> {
    const ator = await carregarAtor(this.sessao, this.usuarios);
    if (!ator.ok) return ator;

    if (papel !== "lider_setor" && papel !== "funcionario") {
      return err(new ValidationError("Papel inválido: só Líder de setor ou Funcionário."));
    }
    const alvo = await this.usuarios.buscarPorId(usuarioId as UsuarioId);
    if (!alvo.ok) return alvo;
    const dependencias = {
      usuarios: this.usuarios,
      auditoria: this.auditoria,
      erros: this.erros,
    };
    const acao = papel === "lider_setor" ? "promover" : "rebaixar";
    if (!alvo.value) {
      const recusa = { ator: ator.value, acao, alvoId: usuarioId } as const;
      return err(await recusarAlvoNaoEncontrado(dependencias, recusa));
    }
    const autorizado = await autorizarSobrePessoa(dependencias, {
      ator: ator.value,
      acao,
      alvo: alvo.value,
    });
    if (!autorizado.ok) return autorizado;
    if (alvo.value.estaDesativado()) {
      return err(new ValidationError("Usuário desativado não pode mudar de papel."));
    }
    if (alvo.value.papel.valor === papel) {
      return err(new ValidationError("O usuário já tem esse papel."));
    }

    if (papel === "lider_setor") {
      const lider = await this.usuarios.buscarLiderAtivoDoSetor(alvo.value.setor);
      if (!lider.ok) return lider;
      if (lider.value) {
        return err(
          new ValidationError(
            `O setor já tem Líder ativo (${lider.value.nome}). ${ORIENTACAO_SETOR_COM_LIDER}`,
          ),
        );
      }
    }

    return this.alteracao.alterar(alvo.value.id, ator.value.id, papel);
  }
}
