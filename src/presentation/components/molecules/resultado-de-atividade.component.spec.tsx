import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ResultadoDeAtividade, type AtividadeDoPasso } from "./resultado-de-atividade.component";

const ATIVIDADE: AtividadeDoPasso = {
  cnae: "7020400",
  cnaeFormatado: "7020-4/00",
  descricao: "Consultoria em gestão empresarial",
  regime: "Simples Nacional",
  anexos: ["III", "V"],
  fatorR: true,
};

describe("ResultadoDeAtividade", () => {
  it("mostra descrição, CNAE e as etiquetas de enquadramento", () => {
    render(<ResultadoDeAtividade atividade={ATIVIDADE} />);

    expect(screen.getByText("Consultoria em gestão empresarial")).toBeInTheDocument();
    expect(screen.getByText("7020-4/00")).toBeInTheDocument();
    expect(screen.getByText("Simples Nacional")).toBeInTheDocument();
    expect(screen.getByText("Anexo III, V")).toBeInTheDocument();
    expect(screen.getByText("Fator R")).toBeInTheDocument();
  });

  it("sem anexos e sem Fator R, não mostra essas etiquetas", () => {
    render(<ResultadoDeAtividade atividade={{ ...ATIVIDADE, anexos: [], fatorR: false }} />);

    expect(screen.queryByText(/Anexo/)).not.toBeInTheDocument();
    expect(screen.queryByText("Fator R")).not.toBeInTheDocument();
  });

  it("só oferece as ações recebidas e as dispara", async () => {
    const aoRemover = jest.fn();
    render(<ResultadoDeAtividade atividade={ATIVIDADE} aoRemover={aoRemover} />);

    expect(
      screen.queryByRole("button", { name: /^Definir como principal/ }),
    ).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: /^Remover/ }));

    expect(aoRemover).toHaveBeenCalledTimes(1);
  });

  it("ocupado desabilita as ações", () => {
    render(
      <ResultadoDeAtividade atividade={ATIVIDADE} ocupado aoAdicionarSecundaria={jest.fn()} />,
    );

    expect(screen.getByRole("button", { name: /^Adicionar como secundária/ })).toBeDisabled();
  });
});
