/** @jest-environment node */
import type { NotificacoesDasFichasRepository } from "@/modules/fichas/application/ports/out/notificacoes-das-fichas.repository";
import { NotificarPendenciasDasFichas } from "@/modules/fichas/application/use-cases/notificar-pendencias-das-fichas.use-case";
import type { MarcoDoPrazo } from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok } from "@/shared/kernel/result";

class NotificacoesEmMemoria implements NotificacoesDasFichasRepository {
  readonly enviadas: string[] = [];
  private readonly marcados = new Set<string>();
  pendentes: string[] = [];
  links: { id: string; expiraEm: Date }[] = [];
  prazos: { fichaId: string; chave: string; prazo: string }[] = [];
  falharEm: string | null = null;

  async listarFichasComEventoPendente() {
    return ok(this.pendentes.filter((id) => !this.marcados.has(`evento:${id}`)));
  }

  async notificarPendentes(fichaId: string) {
    return this.marcar(`evento:${fichaId}`, fichaId);
  }

  async listarLinksExpiradosSemNotificacao(agora: Date) {
    return ok(
      this.links
        .filter((link) => link.expiraEm <= agora && !this.marcados.has(link.id))
        .map((link) => link.id),
    );
  }

  async notificarLinkExpirado(linkId: string) {
    return this.marcar(linkId, linkId);
  }

  async listarPrazosEmAberto() {
    return ok(this.prazos);
  }

  async notificarPrazo(fichaId: string, chave: string, marco: MarcoDoPrazo) {
    return this.marcar(`${fichaId}:${chave}:${marco}`, fichaId);
  }

  private marcar(marca: string, alvo: string) {
    if (this.falharEm === alvo) return err(new PersistenciaError("Banco fora"));
    if (this.marcados.has(marca)) return ok(false);
    this.marcados.add(marca);
    this.enviadas.push(marca);
    return ok(true);
  }
}

const MEIO_DIA = (data: string) => new Date(`${data}T15:00:00Z`);

function montar(hoje = "2026-03-01") {
  const banco = new NotificacoesEmMemoria();
  const relogio = { agora: MEIO_DIA(hoje) };
  const caso = new NotificarPendenciasDasFichas(banco, () => relogio.agora);
  return { banco, relogio, executar: () => caso.execute() };
}

const prazo = (data: string) => ({ fichaId: "f1", chave: "procuracao", prazo: data });

describe("NotificarPendenciasDasFichas", () => {
  it("o link vencido avisa uma vez, e o que ainda vale não avisa", async () => {
    const { banco, executar } = montar();
    banco.links = [
      { id: "vencido", expiraEm: MEIO_DIA("2026-02-28") },
      { id: "valendo", expiraEm: MEIO_DIA("2026-03-05") },
    ];

    const primeira = await executar();
    const segunda = await executar();

    expect(primeira).toEqual({ ok: true, value: { pendentes: 0, links: 1, prazos: 0, falhas: 0 } });
    expect(segunda).toEqual({ ok: true, value: { pendentes: 0, links: 0, prazos: 0, falhas: 0 } });
    expect(banco.enviadas).toEqual(["vencido"]);
  });

  it("cada marco do prazo avisa uma vez: faltando 7 dias e depois vencida", async () => {
    const { banco, relogio, executar } = montar("2026-03-01");
    banco.prazos = [prazo("2026-03-09")];

    await executar();
    expect(banco.enviadas).toEqual([]);
    for (const dia of ["2026-03-02", "2026-03-03", "2026-03-09", "2026-03-10", "2026-03-11"]) {
      relogio.agora = MEIO_DIA(dia);
      await executar();
    }

    expect(banco.enviadas).toEqual(["f1:procuracao:a_vencer", "f1:procuracao:vencida"]);
  });

  it("o dia é o do escritório, não o de UTC", async () => {
    const { banco, relogio, executar } = montar();
    banco.prazos = [prazo("2026-03-09")];
    relogio.agora = new Date("2026-03-10T01:00:00Z");

    await executar();

    expect(banco.enviadas).toEqual(["f1:procuracao:a_vencer"]);
  });

  it("reenvia a notificação que a transição não conseguiu gravar, uma vez", async () => {
    const { banco, executar } = montar();
    banco.pendentes = ["f9"];

    const primeira = await executar();
    const segunda = await executar();

    expect(primeira).toEqual({
      ok: true,
      value: { pendentes: 1, links: 0, prazos: 0, falhas: 0 },
    });
    expect(segunda).toEqual({ ok: true, value: { pendentes: 0, links: 0, prazos: 0, falhas: 0 } });
    expect(banco.enviadas).toEqual(["evento:f9"]);
  });

  it("a falha de um não impede os outros, e conta em falhas", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    const { banco, executar } = montar();
    banco.links = [{ id: "quebrado", expiraEm: MEIO_DIA("2026-02-01") }];
    banco.prazos = [prazo("2026-02-01")];
    banco.falharEm = "quebrado";

    const resultado = await executar();

    expect(resultado).toEqual({
      ok: true,
      value: { pendentes: 0, links: 0, prazos: 1, falhas: 1 },
    });
  });
});
