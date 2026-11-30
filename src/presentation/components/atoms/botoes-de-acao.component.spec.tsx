import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  BotaoCancelar,
  BotaoEditar,
  BotaoExcluir,
  BotaoSalvar,
} from "@/presentation/components/atoms/botoes-de-acao.component";

describe("botões de ação", () => {
  it("modo texto mostra o rótulo padrão de cada ação, em botão comum", () => {
    render(
      <>
        <BotaoSalvar />
        <BotaoCancelar />
        <BotaoExcluir />
        <BotaoEditar />
      </>,
    );
    for (const nome of ["Salvar", "Cancelar", "Remover", "Editar"]) {
      expect(screen.getByRole("button", { name: nome })).toHaveAttribute("type", "button");
    }
  });

  it("a cor é da ação: verde confirma, vermelho descarta, neutro edita", () => {
    render(
      <>
        <BotaoSalvar />
        <BotaoCancelar />
        <BotaoExcluir />
        <BotaoEditar />
      </>,
    );
    expect(screen.getByRole("button", { name: "Salvar" })).toHaveClass("bg-primary");
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveClass("bg-destructive");
    expect(screen.getByRole("button", { name: "Remover" })).toHaveClass("bg-destructive");
    expect(screen.getByRole("button", { name: "Editar" })).toHaveClass("border-input");
  });

  it("modo ícone leva o rótulo em aria-label e title, sem texto visível, no tamanho único", () => {
    render(<BotaoExcluir modo="icone" rotulo="Remover contato 2" />);
    const botao = screen.getByRole("button", { name: "Remover contato 2" });
    expect(botao).toHaveAttribute("title", "Remover contato 2");
    expect(botao).toHaveTextContent("");
    expect(botao).toHaveClass("size-8");
  });

  it("ocupado fica focável em aria-disabled, não dispara o clique e troca o texto", async () => {
    const onClick = jest.fn();
    render(<BotaoSalvar ocupado rotuloOcupado="Salvando…" onClick={onClick} />);
    const botao = screen.getByRole("button", { name: "Salvando…" });
    expect(botao).toHaveAttribute("aria-disabled", "true");
    expect(botao).toHaveAttribute("aria-busy", "true");
    expect(botao).not.toBeDisabled();
    botao.focus();
    expect(botao).toHaveFocus();
    await userEvent.click(botao, { pointerEventsCheck: 0 });
    expect(onClick).not.toHaveBeenCalled();
  });

  it("repassa o clique quando livre e aceita type submit", async () => {
    const onClick = jest.fn();
    render(<BotaoSalvar type="submit" onClick={onClick} />);
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Salvar" })).toHaveAttribute("type", "submit");
  });
});
