import { criarAdminLocal } from "../../../../../test-support/admin-supabase-local";
import { SupabaseRegistroDaRodadaGateway } from "./supabase-registro-da-rodada.gateway";

const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";
const admin = criarAdminLocal(SERVICE_KEY);
const gateway = new SupabaseRegistroDaRodadaGateway(admin);
// dia fora de qualquer rodada real, para não colidir com outras suítes
const dia = "2000-01-05";
let clienteId: string;

beforeAll(async () => {
  const { data, error } = await admin.from("clientes").select("id").limit(1).single();
  if (error) throw error;
  clienteId = data.id;
  await admin.from("lembretes_atendidos").delete().eq("dia", dia);
});

afterAll(async () => {
  await admin.from("lembretes_atendidos").delete().eq("dia", dia);
});

describe("SupabaseRegistroDaRodadaGateway", () => {
  it("só a primeira reivindicação do dia vence, e cada tarefa conta à parte", async () => {
    const resultados = await Promise.all([
      gateway.reivindicar(dia, clienteId, "rodada"),
      gateway.reivindicar(dia, clienteId, "rodada"),
    ]);

    expect(resultados.map((r) => r.ok && r.value).sort()).toEqual([false, true]);
    const semDas = await gateway.atendidos(dia, "das");
    expect(semDas.ok && semDas.value.size).toBe(0);
    const das = await gateway.reivindicar(dia, clienteId, "das");
    expect(das.ok && das.value).toBe(true);
    const atendidos = await gateway.atendidos(dia, "rodada");
    expect(atendidos.ok && [...atendidos.value]).toEqual([clienteId]);
  });

  it("dia sem rodada não tem ninguém atendido", async () => {
    const atendidos = await gateway.atendidos("2000-01-10", "rodada");

    expect(atendidos.ok && atendidos.value.size).toBe(0);
  });
});
