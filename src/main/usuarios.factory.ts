import { ConsoleRegistroDeErrosGateway } from "@/modules/usuarios/infra/gateways/console-registro-de-erros.gateway";

import "server-only";

import { makeRegistrarAcao } from "@/main/auditoria.factory";
import { createSupabaseAdmin } from "@/main/supabase-admin.factory";
import { createSupabaseServer } from "@/main/supabase-server.factory";
import type { AlterarPapelUsuarioPort } from "@/modules/usuarios/application/ports/in/alterar-papel-usuario.provider";
import type { ContarTrabalhoDaPessoaPort } from "@/modules/usuarios/application/ports/in/contar-trabalho-da-pessoa.provider";
import type { CriarUsuarioPort } from "@/modules/usuarios/application/ports/in/criar-usuario.provider";
import type { DesativarUsuarioPort } from "@/modules/usuarios/application/ports/in/desativar-usuario.provider";
import type { EnviarAvatarPort } from "@/modules/usuarios/application/ports/in/enviar-avatar.provider";
import type { ListarAcoesSobrePessoaPort } from "@/modules/usuarios/application/ports/in/listar-acoes-sobre-pessoa.provider";
import type { ListarPessoasPort } from "@/modules/usuarios/application/ports/in/listar-pessoas.provider";
import type { LoginPort } from "@/modules/usuarios/application/ports/in/login.provider";
import type { LogoutPort } from "@/modules/usuarios/application/ports/in/logout.provider";
import type { ObterAvatarPort } from "@/modules/usuarios/application/ports/in/obter-avatar.provider";
import type { ObterSessaoPort } from "@/modules/usuarios/application/ports/in/obter-sessao.provider";
import type { RemoverAvatarPort } from "@/modules/usuarios/application/ports/in/remover-avatar.provider";
import type { ResolverNomesDeAtoresPort } from "@/modules/usuarios/application/ports/in/resolver-nomes-de-atores.provider";
import type { TrocarSenhaPort } from "@/modules/usuarios/application/ports/in/trocar-senha.provider";
import type { AuditoriaPort } from "@/modules/usuarios/application/ports/out/auditoria.provider";
import { AlterarPapelUsuario } from "@/modules/usuarios/application/use-cases/alterar-papel-usuario.use-case";
import { ContarTrabalhoDaPessoa } from "@/modules/usuarios/application/use-cases/contar-trabalho-da-pessoa.use-case";
import { CriarUsuario } from "@/modules/usuarios/application/use-cases/criar-usuario.use-case";
import { DesativarUsuario } from "@/modules/usuarios/application/use-cases/desativar-usuario.use-case";
import { EnviarAvatar } from "@/modules/usuarios/application/use-cases/enviar-avatar.use-case";
import { ListarAcoesSobrePessoa } from "@/modules/usuarios/application/use-cases/listar-acoes-sobre-pessoa.use-case";
import { ListarPessoas } from "@/modules/usuarios/application/use-cases/listar-pessoas.use-case";
import { Login } from "@/modules/usuarios/application/use-cases/login.use-case";
import { Logout } from "@/modules/usuarios/application/use-cases/logout.use-case";
import { ObterAvatar } from "@/modules/usuarios/application/use-cases/obter-avatar.use-case";
import { ObterSessao } from "@/modules/usuarios/application/use-cases/obter-sessao.use-case";
import { RemoverAvatar } from "@/modules/usuarios/application/use-cases/remover-avatar.use-case";
import { ResolverNomesDeAtores } from "@/modules/usuarios/application/use-cases/resolver-nomes-de-atores.use-case";
import { TrocarSenha } from "@/modules/usuarios/application/use-cases/trocar-senha.use-case";
import { SupabaseAlteracaoPapelGateway } from "@/modules/usuarios/infra/gateways/supabase-alteracao-papel.gateway";
import { SupabaseAuthAdminGateway } from "@/modules/usuarios/infra/gateways/supabase-auth-admin.gateway";
import { SupabaseAvatarArmazenamentoGateway } from "@/modules/usuarios/infra/gateways/supabase-avatar-armazenamento.gateway";
import { SupabaseAvatarMarcaGateway } from "@/modules/usuarios/infra/gateways/supabase-avatar-marca.gateway";
import { SupabaseDesativacaoGateway } from "@/modules/usuarios/infra/gateways/supabase-desativacao.gateway";
import { SupabaseFinalizarTrocaSenhaGateway } from "@/modules/usuarios/infra/gateways/supabase-finalizar-troca-senha.gateway";
import { SupabaseSessaoGateway } from "@/modules/usuarios/infra/gateways/supabase-sessao.gateway";
import { SupabaseUsuarioRepository } from "@/modules/usuarios/infra/repositories/usuario.repository";
import { err, ok } from "@/shared/kernel/result";

const errosUsuarios = new ConsoleRegistroDeErrosGateway();

function auditoriaViaModuloAuditoria(): AuditoriaPort {
  return {
    registrar: async (input) => {
      const registrarAcao = await makeRegistrarAcao();
      const resultado = await registrarAcao.execute(input);
      if (!resultado.ok) return err(resultado.error);
      return ok(undefined);
    },
  };
}

export async function makeLogin(): Promise<LoginPort> {
  const supabase = await createSupabaseServer();
  return new Login(
    new SupabaseSessaoGateway(supabase),
    new SupabaseUsuarioRepository(supabase),
    errosUsuarios,
  );
}

export async function makeLogout(): Promise<LogoutPort> {
  const supabase = await createSupabaseServer();
  return new Logout(new SupabaseSessaoGateway(supabase));
}

export async function makeObterSessao(): Promise<ObterSessaoPort> {
  const supabase = await createSupabaseServer();
  return new ObterSessao(
    new SupabaseSessaoGateway(supabase),
    new SupabaseUsuarioRepository(supabase),
    errosUsuarios,
  );
}

export async function makeCriarUsuario(): Promise<CriarUsuarioPort> {
  const supabase = await createSupabaseServer();
  return new CriarUsuario(
    new SupabaseSessaoGateway(supabase),
    new SupabaseUsuarioRepository(supabase),
    new SupabaseAuthAdminGateway(createSupabaseAdmin()),
    auditoriaViaModuloAuditoria(),
    errosUsuarios,
  );
}

export async function makeTrocarSenha(): Promise<TrocarSenhaPort> {
  const supabase = await createSupabaseServer();
  return new TrocarSenha(
    new SupabaseSessaoGateway(supabase),
    new SupabaseUsuarioRepository(supabase),
    new SupabaseFinalizarTrocaSenhaGateway(createSupabaseAdmin()),
    auditoriaViaModuloAuditoria(),
    errosUsuarios,
  );
}

export async function makeListarPessoas(): Promise<ListarPessoasPort> {
  const supabase = await createSupabaseServer();
  return new ListarPessoas(
    new SupabaseSessaoGateway(supabase),
    new SupabaseUsuarioRepository(supabase),
  );
}

export async function makeListarAcoesSobrePessoa(): Promise<ListarAcoesSobrePessoaPort> {
  const supabase = await createSupabaseServer();
  return new ListarAcoesSobrePessoa(
    new SupabaseSessaoGateway(supabase),
    new SupabaseUsuarioRepository(supabase),
  );
}

export async function makeResolverNomesDeAtores(): Promise<ResolverNomesDeAtoresPort> {
  const supabase = await createSupabaseServer();
  return new ResolverNomesDeAtores(new SupabaseUsuarioRepository(supabase));
}

export async function makeContarTrabalhoDaPessoa(): Promise<ContarTrabalhoDaPessoaPort> {
  const supabase = await createSupabaseServer();
  return new ContarTrabalhoDaPessoa(
    new SupabaseSessaoGateway(supabase),
    new SupabaseUsuarioRepository(supabase),
    new SupabaseDesativacaoGateway(createSupabaseAdmin()),
  );
}

export async function makeDesativarUsuario(): Promise<DesativarUsuarioPort> {
  const supabase = await createSupabaseServer();
  const supabaseAdmin = createSupabaseAdmin();
  return new DesativarUsuario(
    new SupabaseSessaoGateway(supabase),
    new SupabaseUsuarioRepository(supabase),
    new SupabaseDesativacaoGateway(supabaseAdmin),
    new SupabaseAuthAdminGateway(supabaseAdmin),
    new SupabaseAvatarArmazenamentoGateway(supabaseAdmin),
    new SupabaseAvatarMarcaGateway(supabaseAdmin),
    auditoriaViaModuloAuditoria(),
    errosUsuarios,
    new SupabaseUsuarioRepository(supabaseAdmin),
  );
}

export async function makeAlterarPapelUsuario(): Promise<AlterarPapelUsuarioPort> {
  const supabase = await createSupabaseServer();
  const supabaseAdmin = createSupabaseAdmin();
  return new AlterarPapelUsuario(
    new SupabaseSessaoGateway(supabase),
    new SupabaseUsuarioRepository(supabase),
    new SupabaseAlteracaoPapelGateway(supabaseAdmin),
    auditoriaViaModuloAuditoria(),
    errosUsuarios,
    new SupabaseUsuarioRepository(supabaseAdmin),
  );
}

export async function makeEnviarAvatar(): Promise<EnviarAvatarPort> {
  const supabase = await createSupabaseServer();
  const supabaseAdmin = createSupabaseAdmin();
  return new EnviarAvatar(
    new SupabaseSessaoGateway(supabase),
    new SupabaseUsuarioRepository(supabase),
    new SupabaseAvatarArmazenamentoGateway(supabaseAdmin),
    new SupabaseAvatarMarcaGateway(supabaseAdmin),
    auditoriaViaModuloAuditoria(),
    errosUsuarios,
  );
}

export async function makeRemoverAvatar(): Promise<RemoverAvatarPort> {
  const supabase = await createSupabaseServer();
  const supabaseAdmin = createSupabaseAdmin();
  return new RemoverAvatar(
    new SupabaseSessaoGateway(supabase),
    new SupabaseUsuarioRepository(supabase),
    new SupabaseAvatarArmazenamentoGateway(supabaseAdmin),
    new SupabaseAvatarMarcaGateway(supabaseAdmin),
    auditoriaViaModuloAuditoria(),
    errosUsuarios,
  );
}

export async function makeObterAvatar(): Promise<ObterAvatarPort> {
  const supabase = await createSupabaseServer();
  return new ObterAvatar(
    new SupabaseSessaoGateway(supabase),
    new SupabaseUsuarioRepository(supabase),
    new SupabaseAvatarArmazenamentoGateway(createSupabaseAdmin()),
  );
}
