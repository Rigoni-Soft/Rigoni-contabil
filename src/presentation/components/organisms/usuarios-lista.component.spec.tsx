import { render, screen } from "@testing-library/react";

import { UsuariosLista } from "./usuarios-lista.component";

const usuarios = [
  { id: "a1", nome: "Cledson", email: "c@x.local", papel: "admin", setor: "administrativo" },
  { id: "f1", nome: "Jéssica", email: "j@x.local", papel: "funcionario", setor: "financeiro" },
];

describe("UsuariosLista", () => {
  it("mostra nome, e-mail, papel e setor de cada usuário", () => {
    render(
      <UsuariosLista
        rotulosDeSetor={{ administrativo: "Administrativo", financeiro: "Financeiro" }}
        usuarios={usuarios}
      />,
    );

    expect(screen.getByText("Jéssica")).toBeInTheDocument();
    expect(screen.getByText(/j@x\.local · Funcionário · Financeiro/)).toBeInTheDocument();
  });

  it("Setor criado depois aparece pelo nome do servidor; sem entrada, pelo slug", () => {
    render(
      <UsuariosLista
        rotulosDeSetor={{ juridico: "Jurídico" }}
        usuarios={[
          { ...usuarios[1], setor: "juridico" },
          { ...usuarios[1], id: "f2", setor: "fantasma" },
        ]}
      />,
    );

    expect(screen.getByText(/Funcionário · Jurídico/)).toBeInTheDocument();
    expect(screen.getByText(/Funcionário · fantasma/)).toBeInTheDocument();
  });

  it("avisa quando a conta está desativada com o bloqueio ainda pendente", () => {
    render(
      <UsuariosLista
        rotulosDeSetor={{}}
        usuarios={[{ ...usuarios[0], desativacaoPendente: true }]}
      />,
    );

    expect(screen.getByText(/conclusão pendente/)).toBeInTheDocument();
  });
});
