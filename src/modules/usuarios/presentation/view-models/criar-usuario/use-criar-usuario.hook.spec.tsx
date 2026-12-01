import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { useCriarUsuario } from "./use-criar-usuario.hook";

const criarUsuarioActionMock = jest.fn();
jest.mock("./criar-usuario.actions", () => ({
  criarUsuarioAction: (v: unknown) => criarUsuarioActionMock(v),
}));

// Ponte mínima: liga campos e submit ao hook, que não renderiza nada.
function Ponte() {
  const hook = useCriarUsuario({
    papeisDisponiveis: ["funcionario"],
    setoresDisponiveis: [{ slug: "simples_nacional", nome: "Simples Nacional" }],
  });
  return (
    <form onSubmit={hook.onSubmit}>
      <input aria-label="nome" {...hook.register("nome")} />
      <input aria-label="email" {...hook.register("email")} />
      <input aria-label="papel" {...hook.register("papel")} />
      <input aria-label="setor" {...hook.register("setor")} />
      <button type="submit">enviar</button>
      <button type="button" onClick={hook.onCadastrarNovo}>
        novo
      </button>
      <output aria-label="erro-servidor">{hook.erroServidor}</output>
      <output aria-label="criado">{hook.criado?.senhaProvisoria}</output>
    </form>
  );
}

async function preencherEEnviar() {
  const usuario = userEvent.setup();
  await usuario.type(screen.getByLabelText("nome"), "Ana Souza");
  await usuario.type(screen.getByLabelText("email"), "ana@rigonicontabil.local");
  await usuario.type(screen.getByLabelText("papel"), "funcionario");
  await usuario.type(screen.getByLabelText("setor"), "simples_nacional");
  await usuario.click(screen.getByRole("button", { name: "enviar" }));
}

describe("useCriarUsuario", () => {
  beforeEach(() => criarUsuarioActionMock.mockReset());

  it("guarda a conta criada com a senha provisória devolvida pela action", async () => {
    criarUsuarioActionMock.mockResolvedValue({
      ok: true,
      data: {
        usuario: { nome: "Ana Souza", email: "ana@rigonicontabil.local" },
        senhaProvisoria: "prov-123",
      },
    });
    render(<Ponte />);

    await preencherEEnviar();

    expect(criarUsuarioActionMock).toHaveBeenCalledWith({
      nome: "Ana Souza",
      email: "ana@rigonicontabil.local",
      papel: "funcionario",
      setor: "simples_nacional",
    });
    expect(screen.getByLabelText("criado")).toHaveTextContent("prov-123");
  });

  it("mostra a recusa da action e não guarda conta", async () => {
    criarUsuarioActionMock.mockResolvedValue({ ok: false, error: { message: "E-mail em uso" } });
    render(<Ponte />);

    await preencherEEnviar();

    expect(screen.getByLabelText("erro-servidor")).toHaveTextContent("E-mail em uso");
    expect(screen.getByLabelText("criado")).toBeEmptyDOMElement();
  });

  it("não trava quando a action lança", async () => {
    criarUsuarioActionMock.mockRejectedValue(new Error("rede"));
    render(<Ponte />);

    await preencherEEnviar();

    expect(screen.getByLabelText("erro-servidor")).toHaveTextContent(/falha inesperada/i);
  });

  it("'cadastrar novo' limpa a conta criada e o erro", async () => {
    criarUsuarioActionMock.mockResolvedValue({
      ok: true,
      data: { usuario: { nome: "Ana", email: "a@a.com" }, senhaProvisoria: "prov-123" },
    });
    render(<Ponte />);
    await preencherEEnviar();

    await userEvent.setup().click(screen.getByRole("button", { name: "novo" }));

    expect(screen.getByLabelText("criado")).toBeEmptyDOMElement();
    expect(screen.getByLabelText("nome")).toHaveValue("");
  });
});
