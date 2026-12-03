import type {
  AlterarPapelUsuarioInput,
  AlterarPapelUsuarioPort,
} from "@/modules/usuarios/application/ports/in/alterar-papel-usuario.provider";
import {
  ORIENTACAO_SETOR_COM_LIDER,
  type AlteracaoPapelPort,
} from "@/modules/usuarios/application/ports/out/alteracao-papel.provider";
import type { AlvoDaRecusaRepository } from "@/modules/usuarios/application/ports/out/alvo-da-recusa.repository";
import type { AuditoriaPort } from "@/modules/usuarios/application/ports/out/auditoria.provider";
import type { RegistroDeErrosPort } from "@/modules/usuarios/application/ports/out/registro-de-erros.provider";
import type { SessaoPort } from "@/modules/usuarios/application/ports/out/sessao.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import {
  auditarRecusaSobre,
  autorizarSobrePessoa,
  rastrearRecusaDoBanco,
} from "@/modules/usuarios/application/services/autorizar-sobre-pessoa.service";
import { carregarAtor } from "@/modules/usuarios/application/services/carregar-ator.service";
import type { AcaoSobrePessoa } from "@/modules/usuarios/domain/services/matriz-de-pessoas.service";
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
    private readonly alvosDaRecusa: AlvoDaRecusaRepository,
  ) {}

  async execute({ usuarioId, papel }: AlterarPapelUsuarioInput): Promise<Result<void, AppError>> {
    const ator = await carregarAtor(this.sessao, this.usuarios);
    if (!ator.ok) return ator;

    if (papel !== "lider_setor" && papel !== "funcionario") {
      return err(new ValidationError("Papel inválido: só Líder de setor ou Funcionário."));
    }
    const dependencias = {
      usuarios: this.usuarios,
      auditoria: this.auditoria,
      erros: this.erros,
      alvosDaRecusa: this.alvosDaRecusa,
    };
    const acao: AcaoSobrePessoa = papel === "lider_setor" ? "promover" : "rebaixar";
    const alvo = await autorizarSobrePessoa(dependencias, {
      ator: ator.value,
      acao,
      alvoId: usuarioId,
    });
    if (!alvo.ok) return alvo;
    const pedido = { ator: ator.value, acao, alvo: alvo.value };
    const recusar = async (motivo: string) => {
      await auditarRecusaSobre(dependencias, pedido);
      return err(new ValidationError(motivo));
    };
    if (alvo.value.estaDesativado()) return recusar("Usuário desativado não pode mudar de papel.");
    if (alvo.value.papel.valor === papel) return recusar("O usuário já tem esse papel.");

    if (papel === "lider_setor") {
      const lider = await this.usuarios.buscarLiderAtivoDoSetor(alvo.value.setor);
      if (!lider.ok) return lider;
      if (lider.value) {
        return recusar(
          `O setor já tem Líder ativo (${lider.value.nome}). ${ORIENTACAO_SETOR_COM_LIDER}`,
        );
      }
    }

    const alterado = await this.alteracao.alterar(alvo.value.id, ator.value.id, papel);
    if (!alterado.ok) {
      await rastrearRecusaDoBanco(dependencias, pedido, alterado.error);
    }
    return alterado;
  }
}
