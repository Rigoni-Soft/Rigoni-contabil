import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AuditoriaFeedFiltro } from "@/presentation/components/organisms/auditoria-feed-filtro.component";

import { buscarAtoresAction, listarRegistrosAction } from "./feed.actions";
import { useFeed } from "./use-feed.hook";

jest.mock("@/modules/auditoria/presentation/view-models/feed/feed.actions", () => ({
  listarRegistrosAction: jest.fn().mockResolvedValue({ ok: true, data: [] }),
  buscarAtoresAction: jest.fn(),
}));

const ANA = { id: "11111111-1111-1111-1111-111111111111", nome: "Ana Souza" };
const ANABEL = { id: "22222222-2222-2222-2222-222222222222", nome: "Anabel Lima" };
const AVISO = "Escolha um usuário da lista.";
const ERRO_DE_BUSCA = "Não foi possível buscar usuários. Tente de novo.";

function Wrapper() {
  const { register, campoDeAtor, errors, aoSubmeter, aoLimpar } = useFeed([], []);
  return (
    <AuditoriaFeedFiltro
      setores={[]}
      campoDeAtor={campoDeAtor}
      register={register}
      errors={errors}
      onSubmit={aoSubmeter}
      onLimpar={aoLimpar}
    />
  );
}

function montar() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Wrapper />
    </QueryClientProvider>,
  );
  return { usuario: userEvent.setup(), campo: screen.getByLabelText("Ator") };
}

async function digitarEEsperarLista() {
  const montado = montar();
  await montado.usuario.type(montado.campo, "ana");
  await screen.findByRole("listbox");
  return montado;
}

const destacada = () =>
  within(screen.getByRole("listbox")).queryByRole("option", { selected: true })?.textContent ??
  null;

describe("useCampoDeAtor", () => {
  beforeEach(() => {
    (buscarAtoresAction as jest.Mock)
      .mockReset()
      .mockResolvedValue({ ok: true, data: { atores: [ANA, ANABEL], temMais: false } });
    (listarRegistrosAction as jest.Mock).mockClear();
  });

  it("as setas movem o destaque sem passar do primeiro nem do último", async () => {
    const { usuario } = await digitarEEsperarLista();

    expect(destacada()).toBeNull();
    await usuario.keyboard("{ArrowUp}");
    expect(destacada()).toContain("Anabel Lima");
    await usuario.keyboard("{ArrowDown}");
    expect(destacada()).toContain("Anabel Lima");
    await usuario.keyboard("{ArrowUp}{ArrowUp}{ArrowUp}");
    expect(destacada()).toContain("Ana Souza");
  });

  it("o teclado rola a lista até a opção destacada; o mouse não", async () => {
    const rolar = jest.fn();
    Element.prototype.scrollIntoView = rolar;
    const { usuario } = await digitarEEsperarLista();

    const opcoes = within(screen.getByRole("listbox")).getAllByRole("option");

    await usuario.hover(opcoes[0]);
    expect(rolar).not.toHaveBeenCalled();
    await usuario.keyboard("{ArrowDown}");

    expect(rolar).toHaveBeenCalledWith({ block: "nearest" });
    expect(rolar.mock.contexts.at(-1)).toBe(opcoes[1]);
  });

  it("ponteiro parado sob a lista que rola não rouba o destaque; mover o ponteiro destaca", async () => {
    const { usuario } = await digitarEEsperarLista();
    const opcoes = within(screen.getByRole("listbox")).getAllByRole("option");
    await usuario.keyboard("{ArrowDown}{ArrowDown}");

    fireEvent.mouseEnter(opcoes[0]);
    expect(destacada()).toContain("Anabel Lima");

    await usuario.hover(opcoes[0]);
    expect(destacada()).toContain("Ana Souza");
  });

  it("filtrar com termo sem escolha leva o foco ao campo Ator", async () => {
    const { usuario, campo } = await digitarEEsperarLista();

    await usuario.click(screen.getByRole("button", { name: "Filtrar" }));

    await waitFor(() => expect(campo).toHaveFocus());
  });

  it("remover o ator escolhido devolve o foco ao campo", async () => {
    const { usuario, campo } = await digitarEEsperarLista();
    await usuario.keyboard("{ArrowDown}{Enter}");

    await usuario.click(screen.getByRole("button", { name: "Remover ator" }));

    expect(campo).toHaveValue("");
    expect(campo).toHaveFocus();
  });

  it("Enter escolhe o destacado", async () => {
    const { usuario, campo } = await digitarEEsperarLista();

    await usuario.keyboard("{ArrowDown}{Enter}");

    expect(campo).toHaveValue("Ana Souza");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("Escape limpa o termo", async () => {
    const { usuario, campo } = await digitarEEsperarLista();

    await usuario.keyboard("{Escape}");

    expect(campo).toHaveValue("");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("a lista fecha quando o foco sai e reabre quando volta", async () => {
    const { usuario, campo } = await digitarEEsperarLista();

    await usuario.tab();

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(campo).toHaveAttribute("aria-expanded", "false");
    expect(campo).not.toHaveAttribute("aria-controls");

    await usuario.click(campo);

    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  it("não oferece a lista do termo anterior enquanto o novo termo não foi buscado", async () => {
    const { usuario } = await digitarEEsperarLista();

    await usuario.type(screen.getByLabelText("Ator"), "x");

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getAllByText("Buscando…")).not.toHaveLength(0);
  });

  it("falha na busca mostra o erro, não 'Nenhum usuário encontrado.'", async () => {
    (buscarAtoresAction as jest.Mock).mockResolvedValue({
      ok: false,
      error: { code: "CONSULTA_ERROR", message: "Falha ao buscar atores." },
    });
    const { usuario, campo } = montar();

    await usuario.type(campo, "ana");

    expect(await screen.findByRole("alert")).toHaveTextContent(ERRO_DE_BUSCA);
    expect(screen.queryByText("Nenhum usuário encontrado.")).not.toBeInTheDocument();
    expect(campo).toHaveAttribute("aria-invalid", "false");
  });

  it.each([
    ["clicar em Filtrar", "clique"],
    ["apertar Enter", "enter"],
  ])("%s sem escolher ninguém avisa e não filtra", async (_acao, modo) => {
    const { usuario } = await digitarEEsperarLista();

    if (modo === "clique") await usuario.click(screen.getByRole("button", { name: "Filtrar" }));
    else await usuario.keyboard("{Enter}");

    expect(await screen.findByText(AVISO)).toBeInTheDocument();
    expect(listarRegistrosAction).not.toHaveBeenCalled();
  });

  it("o aviso some ao escolher, e aí o feed filtra pelo id", async () => {
    const { usuario } = await digitarEEsperarLista();
    await usuario.keyboard("{Enter}");
    await screen.findByText(AVISO);

    await usuario.keyboard("{ArrowDown}{Enter}");

    expect(screen.queryByText(AVISO)).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Filtrar" }));
    await waitFor(() =>
      expect(listarRegistrosAction).toHaveBeenCalledWith(expect.objectContaining({ ator: ANA.id })),
    );
  });

  it.each([
    [true, 1],
    [false, 0],
  ])("com corte na busca (%s) a tela avisa %i vez", async (temMais, vezes) => {
    (buscarAtoresAction as jest.Mock).mockResolvedValue({
      ok: true,
      data: { atores: [ANA], temMais },
    });

    await digitarEEsperarLista();

    const aviso = /Digite o nome completo/;
    expect(screen.queryAllByText(aviso, { selector: "[aria-hidden='true']" })).toHaveLength(vezes);
  });
});
