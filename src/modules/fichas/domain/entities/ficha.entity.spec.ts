import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { PassoDaFicha } from "@/modules/fichas/domain/value-objects/passo-da-ficha.vo";
import { ConflictError } from "@/shared/errors/conflict.error";

import {
  EMPRESA_COMPLETA,
  fichaDeAbertura,
  LIDER_ADM,
} from "../../../../../test-support/fichas-falsas";

const ator = LIDER_ADM;

const passo = (nome: string) => {
  const criado = PassoDaFicha.criar(nome);
  if (!criado.ok) throw new Error(criado.error.message);
  return criado.value;
};

describe("Ficha", () => {
  it("nasce em rascunho e exige id, tipo e autor", () => {
    const sem = Ficha.builder().build();

    expect(!sem.ok && sem.error.message).toContain("Formulário sem id.");
    expect(!sem.ok && sem.error.message).toContain("Formulário sem autor.");
    expect(!sem.ok && sem.error.message).toContain("Tipo de formulário inválido");
  });

  it("recusa estado e passo desconhecidos ao restaurar", () => {
    const estado = Ficha.builder()
      .restaurar({ id: "a", tipo: "abertura", estado: "x", criadaPor: "b", passos: {} })
      .build();
    const passoInvalido = Ficha.builder()
      .restaurar({
        id: "a",
        tipo: "abertura",
        estado: "rascunho",
        criadaPor: "b",
        passos: { y: {} },
      })
      .build();

    expect(estado.ok).toBe(false);
    expect(passoInvalido.ok).toBe(false);
  });

  it("salvar um passo devolve outra Ficha e deixa a original intacta", () => {
    const original = fichaDeAbertura();

    const alterada = original.salvarPasso(ator, passo("empresa"), EMPRESA_COMPLETA);

    expect(alterada.ok && alterada.value.passos.empresa).toEqual(EMPRESA_COMPLETA);
    expect(original.passos.empresa).toBeUndefined();
  });

  it("o rascunho não exige nada, e enviar exige nome, data e Regime", () => {
    const ficha = fichaDeAbertura();

    expect(ficha.pendenciasParaEnviar()).toHaveLength(3);
    expect(ficha.enviar(ator).ok).toBe(false);
  });

  it("enviar muda o estado e não deixa mais alterar nem enviar de novo", () => {
    const enviada = fichaDeAbertura({ empresa: EMPRESA_COMPLETA }).enviar(ator);

    expect(enviada.ok && enviada.value.estado.valor).toBe("aguardando_confirmacao");
    if (!enviada.ok) return;
    const alteracao = enviada.value.salvarPasso(ator, passo("endereco"), {});
    const reenvio = enviada.value.enviar(ator);
    expect(!alteracao.ok && alteracao.error).toBeInstanceOf(ConflictError);
    expect(!reenvio.ok && reenvio.error).toBeInstanceOf(ConflictError);
  });

  it("a alteração não tem mínimos de envio e a baixa pede data de fim e motivo", () => {
    const restaurar = (tipo: string, passos: Record<string, Record<string, unknown>>) =>
      Ficha.builder()
        .restaurar({ id: "a", tipo, estado: "rascunho", criadaPor: "b", passos })
        .build();
    const alteracao = restaurar("alteracao", {});
    const vazia = restaurar("baixa", {});
    const completa = restaurar("baixa", { baixa: { dataDeFim: "2027-01-31", motivo: "Encerrou" } });

    expect(alteracao.ok && alteracao.value.pendenciasParaEnviar()).toEqual([]);
    expect(vazia.ok && vazia.value.pendenciasParaEnviar()).toHaveLength(2);
    expect(completa.ok && completa.value.pendenciasParaEnviar()).toEqual([]);
  });

  describe("conferirCnpjDeConclusao", () => {
    const comCnpj = (tipo: string, cnpj: unknown) => {
      const criada = Ficha.builder()
        .restaurar({
          id: "a",
          tipo,
          estado: "confirmada",
          criadaPor: "b",
          passos: { empresa: { cnpj } },
        })
        .build();
      if (!criada.ok) throw new Error(criada.error.message);
      return criada.value;
    };

    it.each(["transferencia", "alteracao", "baixa"])(
      "na %s o CNPJ é o do formulário, com ou sem máscara",
      (tipo) => {
        const ficha = comCnpj(tipo, "11.222.333/0001-81");

        expect(ficha.conferirCnpjDeConclusao("11222333000181").ok).toBe(true);
        expect(ficha.conferirCnpjDeConclusao("11222333000262")).toMatchObject({
          ok: false,
          error: { fields: { cnpj: ["Use o CNPJ informado no formulário."] } },
        });
      },
    );

    it("o formulário sem CNPJ recusa qualquer um", () => {
      expect(comCnpj("alteracao", undefined).conferirCnpjDeConclusao("11222333000181").ok).toBe(
        false,
      );
    });

    it("na abertura o CNPJ vem de quem conclui", () => {
      expect(
        comCnpj("abertura", "11222333000262").conferirCnpjDeConclusao("11222333000181"),
      ).toEqual({ ok: true, value: "11222333000181" });
    });
  });
});
