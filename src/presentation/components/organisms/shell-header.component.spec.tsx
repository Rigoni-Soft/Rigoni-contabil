import { render, screen } from "@testing-library/react";

import { ShellHeader } from "./shell-header.component";

describe("ShellHeader", () => {
  it("mostra 'acesso a todos os setores' para Admin, sem citar um setor específico", () => {
    render(
      <ShellHeader
        nome="Cledson"
        papel="admin"
        setor="administrativo"
        setorRotulo="administrativo"
        sino={<button>Notificações</button>}
        sair={<button>Sair</button>}
      />,
    );

    expect(screen.getByText(/acesso a todos os setores/)).toBeInTheDocument();
  });

  it("Admin não vê o sino de notificações; Líder e Funcionário veem", () => {
    const props = {
      nome: "N",
      setor: "simples_nacional",
      setorRotulo: "Simples Nacional",
      sair: <button>Sair</button>,
    };
    const { rerender } = render(
      <ShellHeader {...props} papel="admin" sino={<button>Notificações</button>} />,
    );
    expect(screen.queryByRole("button", { name: "Notificações" })).not.toBeInTheDocument();

    for (const papel of ["lider_setor", "funcionario"]) {
      rerender(<ShellHeader {...props} papel={papel} sino={<button>Notificações</button>} />);
      expect(screen.getByRole("button", { name: "Notificações" })).toBeInTheDocument();
    }
  });

  it("mostra o Setor para Funcionário", () => {
    render(
      <ShellHeader
        nome="Jéssica"
        papel="funcionario"
        setor="simples_nacional"
        setorRotulo="Simples Nacional"
        sino={<button>Notificações</button>}
        sair={<button>Sair</button>}
      />,
    );

    expect(screen.getByText(/Setor: Simples Nacional/)).toBeInTheDocument();
    expect(screen.getByText(/Funcionário/)).toBeInTheDocument();
  });

  it("o avatar mostra a logo do Setor com logo e a do escritório para o Admin e Setor sem logo", () => {
    const props = { nome: "N", sino: <button>Notificações</button>, sair: <button>Sair</button> };
    const logoDoAvatar = () =>
      screen
        .getByRole("link", { name: "Ir para o início" })
        .querySelector("img")
        ?.getAttribute("src");
    const { rerender } = render(
      <ShellHeader {...props} papel="funcionario" setor="contabil" setorRotulo="contabil" />,
    );
    expect(logoDoAvatar()).toBe("/logos/logo-contabil.jpeg");

    rerender(
      <ShellHeader
        {...props}
        papel="lider_setor"
        setor="simples_nacional"
        setorRotulo="simples_nacional"
      />,
    );
    expect(logoDoAvatar()).toBe("/logos/logo-simples-nacional.jpeg");

    rerender(<ShellHeader {...props} papel="admin" setor="contabil" setorRotulo="contabil" />);
    expect(logoDoAvatar()).toBe("/logos/logo-rigoni.jpeg");

    rerender(
      <ShellHeader {...props} papel="funcionario" setor="recepcao" setorRotulo="recepcao" />,
    );
    expect(logoDoAvatar()).toBe("/logos/logo-rigoni.jpeg");
  });

  it("com foto, o avatar aponta para a rota autenticada versionada; sem foto, volta à logo", () => {
    const props = { nome: "N", sino: <button>Notificações</button>, sair: <button>Sair</button> };
    const srcDoAvatar = () =>
      screen
        .getByRole("link", { name: "Ir para o início" })
        .querySelector("img")
        ?.getAttribute("src");
    const { rerender } = render(
      <ShellHeader
        {...props}
        papel="funcionario"
        setor="contabil"
        setorRotulo="contabil"
        avatarAtualizadoEm="2026-11-18T10:00:00.000Z"
      />,
    );
    expect(srcDoAvatar()).toBe("/api/avatar?v=2026-11-18T10%3A00%3A00.000Z");

    rerender(
      <ShellHeader
        {...props}
        papel="funcionario"
        setor="contabil"
        setorRotulo="contabil"
        avatarAtualizadoEm={null}
      />,
    );
    expect(srcDoAvatar()).toBe("/logos/logo-contabil.jpeg");
  });

  it("renderiza o slot de sair recebido por prop", () => {
    render(
      <ShellHeader
        nome="Jéssica"
        papel="lider_setor"
        setor="contabil"
        setorRotulo="contabil"
        sino={<button>Notificações</button>}
        sair={<button>Sair</button>}
      />,
    );

    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
  });

  it("tem um link pro perfil (único caminho de navegação até a troca voluntária de senha)", () => {
    render(
      <ShellHeader
        nome="Jéssica"
        papel="funcionario"
        setor="simples_nacional"
        setorRotulo="Simples Nacional"
        sino={<button>Notificações</button>}
        sair={<button>Sair</button>}
      />,
    );

    expect(screen.getByRole("link", { name: /meu perfil/i })).toHaveAttribute("href", "/perfil");
    expect(screen.queryByRole("link", { name: /trocar senha/i })).not.toBeInTheDocument();
  });

  it("Admin vê 'Cadastrar Líder' apontando pro cadastro de usuário", () => {
    render(
      <ShellHeader
        nome="Cledson"
        papel="admin"
        setor="administrativo"
        setorRotulo="administrativo"
        sino={<button>Notificações</button>}
        sair={<button>Sair</button>}
      />,
    );

    expect(screen.getByRole("link", { name: /cadastrar líder/i })).toHaveAttribute(
      "href",
      "/admin/usuarios/novo",
    );
  });

  it("Líder vê 'Cadastrar Funcionário' apontando pro mesmo cadastro (já escopado no #32)", () => {
    render(
      <ShellHeader
        nome="Jéssica"
        papel="lider_setor"
        setor="contabil"
        setorRotulo="contabil"
        sino={<button>Notificações</button>}
        sair={<button>Sair</button>}
      />,
    );

    expect(screen.getByRole("link", { name: /cadastrar funcionário/i })).toHaveAttribute(
      "href",
      "/admin/usuarios/novo",
    );
  });

  it("Admin vê 'Cadastrar Cliente' apontando pro cadastro de cliente", () => {
    render(
      <ShellHeader
        nome="Cledson"
        papel="admin"
        setor="administrativo"
        setorRotulo="administrativo"
        sino={<button>Notificações</button>}
        sair={<button>Sair</button>}
      />,
    );

    expect(screen.getByRole("link", { name: /cadastrar cliente/i })).toHaveAttribute(
      "href",
      "/admin/clientes/novo",
    );
  });

  it("Admin, ADM e Societário veem 'Fichas'; os demais Setores não", () => {
    const base = { nome: "Ana", sino: <button>Notificações</button>, sair: <button>Sair</button> };
    const { rerender } = render(
      <ShellHeader {...base} papel="admin" setor="administrativo" setorRotulo="ADM" />,
    );
    expect(screen.getByRole("link", { name: "Fichas" })).toHaveAttribute("href", "/fichas");

    rerender(
      <ShellHeader {...base} papel="lider_setor" setor="administrativo" setorRotulo="ADM" />,
    );
    expect(screen.getByRole("link", { name: "Fichas" })).toBeInTheDocument();

    rerender(
      <ShellHeader {...base} papel="funcionario" setor="societario" setorRotulo="Societário" />,
    );
    expect(screen.getByRole("link", { name: "Fichas" })).toBeInTheDocument();

    for (const setor of ["simples_nacional", "tributario", "recepcao", "rh"]) {
      rerender(<ShellHeader {...base} papel="lider_setor" setor={setor} setorRotulo={setor} />);
      expect(screen.queryByRole("link", { name: "Fichas" })).not.toBeInTheDocument();
    }
  });

  it("Líder e Funcionário não veem 'Cadastrar Cliente' (só Admin, #33)", () => {
    render(
      <ShellHeader
        nome="Jéssica"
        papel="lider_setor"
        setor="contabil"
        setorRotulo="contabil"
        sino={<button>Notificações</button>}
        sair={<button>Sair</button>}
      />,
    );

    expect(screen.queryByRole("link", { name: /cadastrar cliente/i })).not.toBeInTheDocument();
  });

  it("Funcionário não vê link de cadastro (não cadastra ninguém)", () => {
    render(
      <ShellHeader
        nome="Jéssica"
        papel="funcionario"
        setor="simples_nacional"
        setorRotulo="Simples Nacional"
        sino={<button>Notificações</button>}
        sair={<button>Sair</button>}
      />,
    );

    expect(screen.queryByRole("link", { name: /cadastrar/i })).not.toBeInTheDocument();
  });

  it("Admin vê o link 'Usuários' (desativação, #58); Líder não", () => {
    const { rerender } = render(
      <ShellHeader
        nome="C"
        papel="admin"
        setor="administrativo"
        setorRotulo="administrativo"
        sino={null}
        sair={<button>Sair</button>}
      />,
    );
    expect(screen.getByRole("link", { name: "Usuários" })).toHaveAttribute(
      "href",
      "/admin/usuarios",
    );

    rerender(
      <ShellHeader
        nome="L"
        papel="lider_setor"
        setor="contabil"
        setorRotulo="contabil"
        sino={null}
        sair={<button>Sair</button>}
      />,
    );
    expect(screen.queryByRole("link", { name: "Usuários" })).not.toBeInTheDocument();
  });

  it("nenhum papel tem o botão 'Fila' no cabeçalho (virou a aba 'Atendimento')", () => {
    const { rerender } = render(
      <ShellHeader
        nome="C"
        papel="admin"
        setor="administrativo"
        setorRotulo="administrativo"
        sino={null}
        sair={<button>Sair</button>}
      />,
    );
    expect(screen.queryByRole("link", { name: "Fila" })).not.toBeInTheDocument();

    for (const papel of ["lider_setor", "funcionario"]) {
      rerender(
        <ShellHeader
          nome="L"
          papel={papel}
          setor="contabil"
          setorRotulo="contabil"
          sino={null}
          sair={<button>Sair</button>}
        />,
      );
      expect(screen.queryByRole("link", { name: "Fila" })).not.toBeInTheDocument();
    }
  });

  describe("menu do celular", () => {
    const base = {
      nome: "Jéssica",
      setor: "contabil",
      setorRotulo: "contabil",
      sino: <button>Notificações</button>,
      sair: <button>Sair</button>,
    };

    it("o botão Menu aponta para o painel que reúne as ações (popover nativo)", () => {
      render(<ShellHeader {...base} papel="funcionario" />);

      const botao = screen.getByRole("button", { name: "Menu" });
      const painel = document.getElementById(botao.getAttribute("popovertarget") ?? "");
      expect(painel).toHaveAttribute("popover", "auto");
      expect(painel).toContainElement(screen.getByRole("link", { name: "Meu perfil" }));
      expect(painel).toContainElement(screen.getByRole("button", { name: "Sair" }));
    });

    it("o sino fica fora do menu, sempre à vista", () => {
      render(<ShellHeader {...base} papel="funcionario" />);

      const botao = screen.getByRole("button", { name: "Menu" });
      const painel = document.getElementById(botao.getAttribute("popovertarget") ?? "");
      expect(painel).not.toContainElement(screen.getByRole("button", { name: "Notificações" }));
    });

    it("as ações por Papel moram no menu: Admin tem as do Admin, Líder cadastra Funcionário", () => {
      const { rerender } = render(<ShellHeader {...base} papel="admin" />);
      for (const nome of [
        "Cadastrar Líder",
        "Cadastrar Cliente",
        "Fichas",
        "Usuários",
        "Feriados",
      ]) {
        expect(screen.getByRole("link", { name: nome })).toBeInTheDocument();
      }

      rerender(<ShellHeader {...base} papel="lider_setor" />);
      expect(screen.getByRole("link", { name: "Cadastrar Funcionário" })).toBeInTheDocument();
      expect(screen.queryByRole("link", { name: "Feriados" })).not.toBeInTheDocument();

      rerender(<ShellHeader {...base} papel="funcionario" />);
      expect(screen.queryByRole("link", { name: /Cadastrar/ })).not.toBeInTheDocument();
    });
  });

  describe("avatar", () => {
    const props = {
      nome: "Jéssica",
      papel: "funcionario",
      setor: "simples_nacional",
      setorRotulo: "simples_nacional",
      sino: null,
      sair: <button>Sair</button>,
    };

    it("é um link para o início, com nome acessível e title, visível em toda largura e sem abrir menu", () => {
      render(<ShellHeader {...props} />);

      const avatar = screen.getByRole("link", { name: "Ir para o início" });
      expect(avatar).toHaveAttribute("href", "/");
      expect(avatar).toHaveAttribute("title", "Ir para o início");
      expect(avatar.className).not.toMatch(/(^|\s)(max-sm:)?hidden(\s|$)/);
      expect(avatar).not.toHaveAttribute("popovertarget");
      expect(avatar.classList).toContain("outline-hidden");
      expect(avatar.classList).toContain("focus-visible:ring-2");
      expect(avatar.classList).toContain("hover:opacity-90");
      expect(avatar.classList).toContain("active:opacity-80");
      expect(avatar.classList).toContain("size-9");
      expect(avatar.classList).toContain("pointer-coarse:size-11");
    });

    it("com a troca de senha pendente o cabeçalho sai sem avatar", () => {
      render(<ShellHeader {...props} comAvatar={false} />);

      expect(screen.queryByRole("link", { name: "Ir para o início" })).not.toBeInTheDocument();
    });
  });
});
