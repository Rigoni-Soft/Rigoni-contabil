/** @jest-environment node */
import { funcoesSemRevoke } from "./check-grants.mjs";

const FUNCAO =
  "CREATE FUNCTION public.situacao(c public.clientes) RETURNS text\n  LANGUAGE sql AS $$ select 1 $$;\n";
const REVOGA = "REVOKE ALL ON FUNCTION public.situacao(public.clientes) FROM PUBLIC, anon;\n";

describe("funcoesSemRevoke", () => {
  it("aponta função nova sem REVOKE", () => {
    expect(funcoesSemRevoke(FUNCAO)).toEqual(["situacao"]);
  });

  it("aceita função nova com REVOKE", () => {
    expect(funcoesSemRevoke(FUNCAO + REVOGA)).toEqual([]);
  });

  it("ignora função de trigger e CREATE OR REPLACE", () => {
    const sql =
      "CREATE FUNCTION public.gatilho() RETURNS trigger LANGUAGE plpgsql AS $$ begin return new; end $$;\n" +
      "CREATE OR REPLACE FUNCTION public.existente() RETURNS text LANGUAGE sql AS $$ select 1 $$;\n";

    expect(funcoesSemRevoke(sql)).toEqual([]);
  });
});
