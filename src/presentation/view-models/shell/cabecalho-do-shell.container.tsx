import { ShellHeader } from "@/presentation/components/organisms/shell-header.component";
import { LogoutButtonContainer } from "@/presentation/view-models/shell/logout-button.container";

export function CabecalhoDoShellContainer({
  sessao,
  sino,
}: {
  sino: React.ReactNode;
  sessao: {
    id: string;
    nome: string;
    papel: string;
    setor: string;
    setorRotulo: string;
    precisaTrocarSenha: boolean;
    avatarAtualizadoEm?: string | null;
  };
}) {
  return (
    <ShellHeader
      nome={sessao.nome}
      papel={sessao.papel}
      setor={sessao.setor}
      setorRotulo={sessao.setorRotulo}
      comAvatar={!sessao.precisaTrocarSenha}
      avatarAtualizadoEm={sessao.avatarAtualizadoEm}
      sair={<LogoutButtonContainer />}
      sino={sino}
    />
  );
}
