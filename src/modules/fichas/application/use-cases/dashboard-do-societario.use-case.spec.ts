import type {
  ConsultaDeProvidenciasEmAbertoDto,
  ContagensDoDashboardDoSocietarioDto,
  PaginaDeProvidenciasEmAbertoDto,
} from "@/modules/fichas/application/dtos/dashboard-do-societario.dto";
import type { DashboardDoSocietarioRepository } from "@/modules/fichas/application/ports/out/dashboard-do-societario.repository";
import {
  ListarProvidenciasEmAberto,
  ObterContagensDoDashboardDoSocietario,
} from "@/modules/fichas/application/use-cases/dashboard-do-societario.use-case";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { ok } from "@/shared/kernel/result";

import {
  ADMIN,
  FUNCIONARIO_RECEPCAO,
  FUNCIONARIO_SOCIETARIO,
  LIDER_ADM,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";

const CONTAGENS: ContagensDoDashboardDoSocietarioDto = {
  fichasParaConcluir: 3,
  providenciasVencidas: 2,
  vencemEm7Dias: 1,
  pedidosDeCancelamentoAAnuir: 0,
};

class DashboardEmMemoria implements DashboardDoSocietarioRepository {
  readonly consultas: ConsultaDeProvidenciasEmAbertoDto[] = [];

  async contagens() {
    return ok(CONTAGENS);
  }

  async providenciasEmAberto(consulta: ConsultaDeProvidenciasEmAbertoDto) {
    this.consultas.push(consulta);
    const pagina: PaginaDeProvidenciasEmAbertoDto = {
      total: 0,
      pagina: consulta.pagina,
      itens: [],
    };
    return ok(pagina);
  }
}

describe("ObterContagensDoDashboardDoSocietario", () => {
  it.each([ADMIN, LIDER_ADM, FUNCIONARIO_SOCIETARIO])("lê as contagens para %#", async (ator) => {
    const resultado = await new ObterContagensDoDashboardDoSocietario(
      sessaoDe(ator),
      new DashboardEmMemoria(),
    ).execute();

    expect(resultado).toEqual({ ok: true, value: CONTAGENS });
  });

  it("recusa Setor fora do ADM e do Societário", async () => {
    const resultado = await new ObterContagensDoDashboardDoSocietario(
      sessaoDe(FUNCIONARIO_RECEPCAO),
      new DashboardEmMemoria(),
    ).execute();

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ForbiddenError);
  });
});

describe("ListarProvidenciasEmAberto", () => {
  const listar = (dashboard = new DashboardEmMemoria(), ator = ADMIN) =>
    new ListarProvidenciasEmAberto(sessaoDe(ator), dashboard);

  it("pede 10 empresas por página", async () => {
    const dashboard = new DashboardEmMemoria();

    await listar(dashboard).execute({ filtro: null, pagina: 1 });

    expect(dashboard.consultas).toEqual([{ filtro: null, pagina: 1, limite: 10 }]);
  });

  it("repassa o filtro e a paginação", async () => {
    const dashboard = new DashboardEmMemoria();

    await listar(dashboard).execute({ filtro: "vencidas", pagina: 3 });

    expect(dashboard.consultas).toEqual([{ filtro: "vencidas", pagina: 3, limite: 10 }]);
  });

  it.each([{ pagina: 0 }, { pagina: 1.5 }])(
    "recusa a paginação %j",
    async ({ pagina }) => {
      const dashboard = new DashboardEmMemoria();

      const resultado = await listar(dashboard).execute({ filtro: null, pagina });

      expect(!resultado.ok && resultado.error).toBeInstanceOf(ValidationError);
      expect(dashboard.consultas).toEqual([]);
    },
  );

  it("recusa Setor fora do ADM e do Societário", async () => {
    const resultado = await listar(new DashboardEmMemoria(), FUNCIONARIO_RECEPCAO).execute({
      filtro: null,
      pagina: 1,
    });

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ForbiddenError);
  });
});
