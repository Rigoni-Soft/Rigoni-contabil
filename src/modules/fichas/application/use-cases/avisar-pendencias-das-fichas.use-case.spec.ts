/** @jest-environment node */
import type { AvisosDasFichasRepository } from "@/modules/fichas/application/ports/out/avisos-das-fichas.repository";
import { AvisarPendenciasDasFichas } from "@/modules/fichas/application/use-cases/avisar-pendencias-das-fichas.use-case";
import type { MarcoDoPrazo } from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok } from "@/shared/kernel/result";

class AvisosEmMemoria implements AvisosDasFichasRepository {
  readonly avisos: string[] = [];
  private readonly marcados = new Set<string>();
  links: { id: string; expiraEm: Date }[] = [];
  prazos: { fichaId: string; chave: string; prazo: string }[] = [];
  falharEm: string | null = null;

  async listarLinksExpiradosSemAviso(agora: Date) {
    return ok(
      this.links
        .filter((link) => link.expiraEm <= agora && !this.marcados.has(link.id))
        .map((link) => link.id),
    );
  }

  async avisarLinkExpirado(linkId: string) {
    return this.marcar(linkId, linkId);
  }

  async listarPrazosEmAberto() {
    return ok(this.prazos);
  }

  async avisarPrazo(fichaId: string, chave: string, marco: MarcoDoPrazo) {
    return this.marcar(`${fichaId}:${chave}:${marco}`, fichaId);
  }

  private marcar(aviso: string, alvo: string) {
    if (this.falharEm === alvo) return err(new PersistenciaError("Banco fora"));
    if (this.marcados.has(aviso)) return ok(false);
    this.marcados.add(aviso);
    this.avisos.push(aviso);
    return ok(true);
  }
}

const MEIO_DIA = (data: string) => new Date(`${data}T15:00:00Z`);

function montar(hoje = "2026-03-01") {
  const avisos = new AvisosEmMemoria();
  const relogio = { agora: MEIO_DIA(hoje) };
  const caso = new AvisarPendenciasDasFichas(avisos, () => relogio.agora);
  return { avisos, relogio, executar: () => caso.execute() };
}

const prazo = (data: string) => ({ fichaId: "f1", chave: "procuracao", prazo: data });

describe("AvisarPendenciasDasFichas", () => {
  it("o link vencido avisa uma vez, e o que ainda vale não avisa", async () => {
    const { avisos, executar } = montar();
    avisos.links = [
      { id: "vencido", expiraEm: MEIO_DIA("2026-02-28") },
      { id: "valendo", expiraEm: MEIO_DIA("2026-03-05") },
    ];

    const primeira = await executar();
    const segunda = await executar();

    expect(primeira).toEqual({ ok: true, value: { links: 1, prazos: 0, falhas: 0 } });
    expect(segunda).toEqual({ ok: true, value: { links: 0, prazos: 0, falhas: 0 } });
    expect(avisos.avisos).toEqual(["vencido"]);
  });

  it("cada marco do prazo avisa uma vez: faltando 7 dias e depois vencida", async () => {
    const { avisos, relogio, executar } = montar("2026-03-01");
    avisos.prazos = [prazo("2026-03-09")];

    await executar();
    expect(avisos.avisos).toEqual([]);
    for (const dia of ["2026-03-02", "2026-03-03", "2026-03-09", "2026-03-10", "2026-03-11"]) {
      relogio.agora = MEIO_DIA(dia);
      await executar();
    }

    expect(avisos.avisos).toEqual(["f1:procuracao:a_vencer", "f1:procuracao:vencida"]);
  });

  it("o dia é o do escritório, não o de UTC", async () => {
    const { avisos, relogio, executar } = montar();
    avisos.prazos = [prazo("2026-03-09")];
    relogio.agora = new Date("2026-03-10T01:00:00Z");

    await executar();

    expect(avisos.avisos).toEqual(["f1:procuracao:a_vencer"]);
  });

  it("a falha de um não impede os outros, e conta em falhas", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    const { avisos, executar } = montar();
    avisos.links = [{ id: "quebrado", expiraEm: MEIO_DIA("2026-02-01") }];
    avisos.prazos = [prazo("2026-02-01")];
    avisos.falharEm = "quebrado";

    const resultado = await executar();

    expect(resultado).toEqual({ ok: true, value: { links: 0, prazos: 1, falhas: 1 } });
  });
});
