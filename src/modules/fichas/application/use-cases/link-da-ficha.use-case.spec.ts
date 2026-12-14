/** @jest-environment node */
import { GerirLinkDaFicha } from "@/modules/fichas/application/use-cases/gerir-link-da-ficha.use-case";
import { ObterLinkDaFicha } from "@/modules/fichas/application/use-cases/obter-link-da-ficha.use-case";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { FORMATO_DO_TOKEN, hashDoToken } from "@/shared/kernel/token-do-link";

import {
  fichaDeAbertura,
  FichaRepositoryEmMemoria,
  FUNCIONARIO_SOCIETARIO,
  LIDER_ADM,
  LinkDaFichaRepositoryEmMemoria,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";

function cenario(estado = "rascunho", ator = LIDER_ADM) {
  const fichas = new FichaRepositoryEmMemoria();
  fichas.fichas.set("ficha-1", fichaDeAbertura({}, estado));
  const links = new LinkDaFichaRepositoryEmMemoria();
  const gerir = new GerirLinkDaFicha(sessaoDe(ator), fichas, links, "segredo");
  const ver = async (agora = links.agora) => {
    const lido = await new ObterLinkDaFicha(sessaoDe(ator), links, "segredo", () => agora).execute(
      "ficha-1",
    );
    if (!lido.ok) throw lido.error;
    return lido.value;
  };
  const executar = (acao: "gerar" | "revogar" | "reabrir") =>
    gerir.execute({ fichaId: "ficha-1", acao });
  return { links, gerir, executar, ver };
}

const diasDepois = (data: Date, dias: number) => new Date(data.getTime() + dias * 86_400_000);

describe("link do prospect", () => {
  it("gera um token de 256 bits e guarda só o hash", async () => {
    const { links, executar, ver } = cenario();

    const gerado = await executar("gerar");

    const token = gerado.ok ? (gerado.value.token ?? "") : "";
    expect(token).toMatch(FORMATO_DO_TOKEN);
    expect(links.hashes).toEqual([await hashDoToken(token)]);
    expect((await ver())?.estado).toBe("ativo");
  });

  it("o endereço pode ser revisto enquanto ativo, e some ao revogar", async () => {
    const { executar, ver } = cenario();
    const gerado = await executar("gerar");

    expect((await ver())?.token).toBe(gerado.ok && gerado.value.token);
    await executar("revogar");
    expect((await ver())?.token).toBeNull();
  });

  it("com outro segredo do servidor o endereço gravado não é remontado", async () => {
    const { links, executar } = cenario();
    await executar("gerar");

    const lido = await new ObterLinkDaFicha(
      sessaoDe(LIDER_ADM),
      links,
      "outro-segredo",
      () => links.agora,
    ).execute("ficha-1");

    expect(lido.ok && lido.value?.token).toBeNull();
  });

  it("gerar outro revoga o anterior: há um ativo por formulário", async () => {
    const { links, executar } = cenario();

    await executar("gerar");
    await executar("gerar");

    expect(links.links.map((link) => link.revogadoEm !== null)).toEqual([true, false]);
  });

  it("vale 7 dias", async () => {
    const { links, executar, ver } = cenario();
    await executar("gerar");

    expect((await ver(diasDepois(links.agora, 6)))?.estado).toBe("ativo");
    expect((await ver(diasDepois(links.agora, 7)))?.estado).toBe("expirado");
  });

  it("revogar fecha e reabrir devolve mais 7 dias", async () => {
    const { links, executar, ver } = cenario();
    await executar("gerar");

    await executar("revogar");
    expect((await ver())?.estado).toBe("revogado");
    links.agora = diasDepois(links.agora, 10);
    await executar("reabrir");

    expect((await ver())?.estado).toBe("ativo");
    expect((await ver(diasDepois(links.agora, 8)))?.estado).toBe("expirado");
  });

  it.each(["gerar", "reabrir"] as const)("só em rascunho se pode %s", async (acao) => {
    const { executar } = cenario("aguardando_confirmacao");

    const resultado = await executar(acao);

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ConflictError);
  });

  it("o Societário não cuida do link, e a Ficha precisa existir", async () => {
    const { executar } = cenario("rascunho", FUNCIONARIO_SOCIETARIO);
    const { gerir } = cenario();

    const semPermissao = await executar("gerar");
    const inexistente = await gerir.execute({ fichaId: "outra", acao: "gerar" });

    expect(!semPermissao.ok && semPermissao.error).toBeInstanceOf(ForbiddenError);
    expect(!inexistente.ok && inexistente.error).toBeInstanceOf(NotFoundError);
  });
});
