import { render, screen } from "@testing-library/react";

import { CabecalhoDoShellContainer } from "./cabecalho-do-shell.container";

jest.mock("@/presentation/view-models/shell/logout-button.container", () => ({
  LogoutButtonContainer: () => <button>Sair</button>,
}));

const sessao = {
  id: "u1",
  nome: "Jéssica",
  papel: "funcionario",
  setor: "simples_nacional",
  setorRotulo: "Simples Nacional",
};

const sino = <button>Notificações</button>;

describe("CabecalhoDoShellContainer", () => {
  it("mostra o avatar-link para o início", () => {
    render(
      <CabecalhoDoShellContainer sessao={{ ...sessao, precisaTrocarSenha: false }} sino={sino} />,
    );

    expect(screen.getByRole("link", { name: "Ir para o início" })).toHaveAttribute("href", "/");
  });

  it("com a troca obrigatória de senha pendente, sai sem avatar", () => {
    render(
      <CabecalhoDoShellContainer sessao={{ ...sessao, precisaTrocarSenha: true }} sino={sino} />,
    );

    expect(screen.queryByRole("link", { name: "Ir para o início" })).not.toBeInTheDocument();
  });

  it("põe no cabeçalho o sino que a página entregou, sem conhecer o módulo dele", () => {
    render(
      <CabecalhoDoShellContainer sessao={{ ...sessao, precisaTrocarSenha: false }} sino={sino} />,
    );

    expect(screen.getByRole("button", { name: "Notificações" })).toBeInTheDocument();
  });
});
