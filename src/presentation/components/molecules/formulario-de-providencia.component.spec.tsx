import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  FormularioDeProvidencia,
  type ValoresDaProvidencia,
} from "./formulario-de-providencia.component";

const valores: ValoresDaProvidencia = {
  estado: "a_fazer",
  data: "",
  valor: "",
  setorDoAcesso: "",
  observacao: "",
  responsavel: "",
};

const opcoesDeEstado = [
  { valor: "a_fazer", rotulo: "A fazer" },
  { valor: "feito", rotulo: "Feito" },
];

function montar(parcial: Partial<React.ComponentProps<typeof FormularioDeProvidencia>> = {}) {
  const props = {
    id: "providencia-1",
    nome: "Vínculo com a prefeitura",
    valores,
    aoMudar: jest.fn(),
    opcoesDeEstado,
    salvando: false,
    aoSalvar: jest.fn(),
    aoCancelar: jest.fn(),
    ...parcial,
  };
  render(<FormularioDeProvidencia {...props} />);
  return props;
}

describe("FormularioDeProvidencia", () => {
  it("abre com o foco no estado e avisa para não colocar senha na observação", () => {
    montar();

    expect(screen.getByLabelText("Estado")).toHaveFocus();
    expect(screen.getByLabelText("Observação")).toHaveAccessibleDescription(
      "Não coloque senha nem dados de acesso na observação.",
    );
  });

  it("só mostra valor e Setor quando a providência os guarda", () => {
    montar();
    expect(screen.queryByLabelText("Protocolo")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Setor que tem o acesso")).not.toBeInTheDocument();
  });

  it("guarda protocolo e Setor no acesso a portal", async () => {
    const { aoMudar } = montar({
      rotuloDoValor: "Protocolo",
      opcoesDeSetor: [{ valor: "simples_nacional", rotulo: "Simples Nacional" }],
    });

    await userEvent.type(screen.getByLabelText("Protocolo"), "7");
    await userEvent.selectOptions(
      screen.getByLabelText("Setor que tem o acesso"),
      "simples_nacional",
    );

    expect(aoMudar).toHaveBeenCalledWith({ valor: "7" });
    expect(aoMudar).toHaveBeenCalledWith({ setorDoAcesso: "simples_nacional" });
  });

  it("salva pelo formulário e cancela pelo botão", async () => {
    const { aoSalvar, aoCancelar } = montar();

    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(aoSalvar).toHaveBeenCalledTimes(1);
    expect(aoCancelar).toHaveBeenCalledTimes(1);
  });

  it("não salva de novo enquanto salva e mostra o erro", async () => {
    const { aoSalvar } = montar({ salvando: true, erro: "Não foi possível salvar." });

    await userEvent.click(screen.getByRole("button", { name: "Salvando…" }));

    expect(aoSalvar).not.toHaveBeenCalled();
    expect(screen.getByText("Não foi possível salvar.")).toBeInTheDocument();
  });
});
