import type { AcaoSobreQuemExiste } from "@/modules/usuarios/domain/services/matriz-de-pessoas.service";

export type AcaoSobrePessoaDto = AcaoSobreQuemExiste;

export type UsuarioDto = {
  id: string;
  nome: string;
  email: string;
  papel: string;
  setor: string;
  precisaTrocarSenha: boolean;
  desativacaoPendente: boolean;
  avatarAtualizadoEm: string | null;
};

export type PessoaListadaDto = UsuarioDto & {
  desativado: boolean;
  acoes: AcaoSobrePessoaDto[];
};
