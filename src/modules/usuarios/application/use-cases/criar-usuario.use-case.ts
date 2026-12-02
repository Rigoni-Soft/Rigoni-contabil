import { usuarioParaDto } from "@/modules/usuarios/application/mappers/usuario-para-dto.mapper";
import { usuarioParaMatriz } from "@/modules/usuarios/application/mappers/usuario-para-matriz.mapper";
import type {
  CriarUsuarioInput,
  CriarUsuarioOutput,
  CriarUsuarioPort,
} from "@/modules/usuarios/application/ports/in/criar-usuario.provider";
import type { AuditoriaPort } from "@/modules/usuarios/application/ports/out/auditoria.provider";
import type { AuthAdminPort } from "@/modules/usuarios/application/ports/out/auth-admin.provider";
import type { RegistroDeErrosPort } from "@/modules/usuarios/application/ports/out/registro-de-erros.provider";
import type { SessaoPort } from "@/modules/usuarios/application/ports/out/sessao.provider";
import type { UsuarioRepository } from "@/modules/usuarios/application/ports/out/usuario.repository";
import { carregarAtor } from "@/modules/usuarios/application/use-cases/carregar-ator.use-case";
import { Usuario } from "@/modules/usuarios/domain/entities/usuario.entity";
import { motivoDaRecusa } from "@/modules/usuarios/domain/services/matriz-de-pessoas.service";
import type { AppError } from "@/shared/errors/app.error";
import { EstadoInconsistenteError } from "@/shared/errors/estado-inconsistente.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, ok, type Result } from "@/shared/kernel/result";

type EtapaDaCriacao = "construir_perfil" | "salvar_perfil" | "registrar_auditoria";

export class CriarUsuario implements CriarUsuarioPort {
  constructor(
    private readonly sessao: SessaoPort,
    private readonly usuarios: UsuarioRepository,
    private readonly authAdmin: AuthAdminPort,
    private readonly auditoria: AuditoriaPort,
    private readonly erros: RegistroDeErrosPort,
  ) {}

  async execute(input: CriarUsuarioInput): Promise<Result<CriarUsuarioOutput, AppError>> {
    const carregado = await carregarAtor(this.sessao, this.usuarios);
    if (!carregado.ok) return carregado;
    const ator = carregado.value;
    const motivo = motivoDaRecusa(usuarioParaMatriz(ator), "cadastrar", input);
    if (motivo) {
      await this.registrarAuditoriaBestEffort(ator.id, input, "falha");
      return err(new ForbiddenError(motivo));
    }

    const conta = await this.authAdmin.criarConta(input.email);
    if (!conta.ok) {
      await this.registrarAuditoriaBestEffort(ator.id, input, "falha");
      return conta;
    }

    const construido = Usuario.builder()
      .comId(conta.value.id)
      .comNome(input.nome)
      .comEmail(input.email)
      .comPapel(input.papel)
      .comSetor(input.setor)
      .build();
    if (!construido.ok)
      return this.falharComCompensacao(
        ator.id,
        input,
        conta.value.id,
        "construir_perfil",
        construido,
      );

    const salvo = await this.usuarios.criar(construido.value);
    if (!salvo.ok)
      return this.falharComCompensacao(ator.id, input, conta.value.id, "salvar_perfil", salvo);

    const auditoria = await this.auditoria.registrar({
      ator: ator.id,
      setor: input.setor,
      acao: "usuario.criar",
      alvo: input.email,
      resultado: "sucesso",
    });
    if (!auditoria.ok)
      return this.falharComCompensacao(
        ator.id,
        input,
        conta.value.id,
        "registrar_auditoria",
        auditoria,
      );

    return ok({
      usuario: usuarioParaDto(construido.value),
      senhaProvisoria: conta.value.senhaProvisoria,
    });
  }

  private async falharComCompensacao(
    atorId: string,
    input: CriarUsuarioInput,
    contaId: string,
    etapa: EtapaDaCriacao,
    resultadoComErro: { ok: false; error: AppError },
  ): Promise<Result<CriarUsuarioOutput, AppError>> {
    const removido = await this.authAdmin.removerConta(contaId);
    if (!removido.ok) {
      this.erros.registrar(
        `Falha ao compensar conta Auth órfã (id=${contaId}, email=${input.email}, etapa=${etapa}) ` +
          `após erro original (${resultadoComErro.error.message}):`,
        removido.error.message,
      );
      await this.registrarAuditoriaBestEffort(atorId, input, "falha_compensacao");
      return err(
        new EstadoInconsistenteError(
          "Falha ao criar usuário e também ao desfazer a conta criada. Conta pode ter ficado " +
            "órfã — contate o suporte técnico.",
          contaId,
        ),
      );
    }
    await this.registrarAuditoriaBestEffort(atorId, input, "falha");
    return resultadoComErro;
  }

  private async registrarAuditoriaBestEffort(
    atorId: string,
    input: CriarUsuarioInput,
    resultado: "falha" | "falha_compensacao",
  ): Promise<void> {
    const registrado = await this.auditoria.registrar({
      ator: atorId,
      setor: input.setor,
      acao: "usuario.criar",
      alvo: input.email,
      resultado,
    });
    if (!registrado.ok)
      this.erros.registrar("Falha ao registrar auditoria:", registrado.error.message);
  }
}
