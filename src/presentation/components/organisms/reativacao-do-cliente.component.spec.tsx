import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ReativacaoDoCliente } from "./reativacao-do-cliente.component";

const montar = (props: Partial<React.ComponentProps<typeof ReativacaoDoCliente>> = {}) => {
  const aoReativar = jest.fn();
  render(
    <ReativacaoDoCliente
      situacao="baixada"
      dataDeFim="31/01/2026"
      abrindo={false}
      aoReativar={aoReativar}
      {...props}
    />,
  );
  return aoReativar;
};

describe("ReativacaoDoCliente", () => {
  it("empresa baixada: diz a data de fim, avisa que o Responsável não volta e oferece Reativar", async () => {
    const aoReativar = montar();

    expect(screen.getByText(/terminou em 31\/01\/2026/)).toBeInTheDocument();
    expect(screen.getByText(/o Responsável não volta/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reativar" }));
    expect(aoReativar).toHaveBeenCalledTimes(1);
  });

  it("baixa futura: segue ativa até a data e oferece Cancelar baixa", async () => {
    const aoReativar = montar({ situacao: "agendada", dataDeFim: "31/12/2099" });

    expect(screen.getByText(/Baixa marcada para 31\/12\/2099/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reativar" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Cancelar baixa" }));
    expect(aoReativar).toHaveBeenCalledTimes(1);
  });

  it("mostra o erro e não aciona de novo enquanto abre", async () => {
    const aoReativar = montar({ abrindo: true, erro: "Não foi possível abrir." });

    await userEvent.click(screen.getByRole("button", { name: "Abrindo…" }));

    expect(screen.getByText("Não foi possível abrir.")).toBeInTheDocument();
    expect(aoReativar).not.toHaveBeenCalled();
  });
});
