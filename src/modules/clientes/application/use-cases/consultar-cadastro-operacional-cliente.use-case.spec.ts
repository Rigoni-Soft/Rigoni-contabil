import type {
  CadastroOperacionalClienteDto,
  ClienteQueryPort,
} from "@/modules/clientes/application/ports/out/cliente-query.provider";
import type { SessaoPort } from "@/modules/clientes/application/ports/out/sessao.provider";
import type { AppError } from "@/shared/errors/app.error";
import { ok, type Result } from "@/shared/kernel/result";

import { cadastroOperacionalDeTeste } from "../../../../../test-support/cadastro-de-teste";
import { ConsultarCadastroOperacionalCliente } from "./consultar-cadastro-operacional-cliente.use-case";

const DTO: CadastroOperacionalClienteDto = cadastroOperacionalDeTeste();

const sessaoCom = (
  autenticado: boolean,
  papel = "funcionario",
  setor = "financeiro",
): SessaoPort => ({
  usuarioAtual: async () => (autenticado ? { id: "u1", papel, setor } : null),
});

class ClienteQueryPortFalso implements ClienteQueryPort {
  constructor(private dto: CadastroOperacionalClienteDto | null) {}
  async buscarCadastroOperacional(): Promise<
    Result<CadastroOperacionalClienteDto | null, AppError>
  > {
    return ok(this.dto);
  }

  async buscarPorTermo() {
    return ok([]);
  }
  async listarResumoOperacional() {
    return ok([]);
  }
  async listarResponsaveisElegiveis() {
    return ok([]);
  }
  async buscarDadosDoCliente() {
    return ok(null);
  }
  async buscarClienteDoSocietario() {
    return ok(null);
  }
  async buscarCadastroRh() {
    return ok(null);
  }
  async buscarResponsavelDoSetor() {
    return ok(null);
  }
}

describe("ConsultarCadastroOperacionalCliente", () => {
  it("devolve o cadastro operacional, nunca com contrato social/alterações no DTO", async () => {
    const query = new ClienteQueryPortFalso(DTO);

    const resultado = await new ConsultarCadastroOperacionalCliente(sessaoCom(true), query).execute(
      DTO.id,
    );

    expect(resultado.ok).toBe(true);
    if (resultado.ok) {
      expect(resultado.value?.empresa).toBe("Padaria Pão Quente Ltda");
      expect(resultado.value).not.toHaveProperty("contratoSocialCaminho");
      expect(resultado.value).not.toHaveProperty("alteracoesContratuais");
    }
  });

  it("devolve null quando o Cliente não existe", async () => {
    const query = new ClienteQueryPortFalso(null);

    const resultado = await new ConsultarCadastroOperacionalCliente(sessaoCom(true), query).execute(
      "inexistente",
    );

    expect(resultado.ok).toBe(true);
    if (resultado.ok) expect(resultado.value).toBeNull();
  });

  it("sem sessão devolve erro e não consulta o Cliente", async () => {
    const query = new ClienteQueryPortFalso(DTO);
    const buscar = jest.spyOn(query, "buscarCadastroOperacional");

    const resultado = await new ConsultarCadastroOperacionalCliente(
      sessaoCom(false),
      query,
    ).execute(DTO.id);

    expect(resultado.ok).toBe(false);
    expect(buscar).not.toHaveBeenCalled();
  });

  it.each(["funcionario", "lider_setor"])(
    "%s do RH não recebe o cadastro operacional e a consulta nem é feita",
    async (papel) => {
      const query = new ClienteQueryPortFalso(DTO);
      const buscar = jest.spyOn(query, "buscarCadastroOperacional");

      const resultado = await new ConsultarCadastroOperacionalCliente(
        sessaoCom(true, papel, "rh"),
        query,
      ).execute(DTO.id);

      expect(resultado.ok).toBe(false);
      expect(buscar).not.toHaveBeenCalled();
    },
  );

  it("Admin continua recebendo o cadastro operacional", async () => {
    const resultado = await new ConsultarCadastroOperacionalCliente(
      sessaoCom(true, "admin", "rh"),
      new ClienteQueryPortFalso(DTO),
    ).execute(DTO.id);

    expect(resultado.ok).toBe(true);
  });
});
