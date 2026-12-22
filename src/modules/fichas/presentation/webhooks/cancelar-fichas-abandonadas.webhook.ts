import {
  makeAutenticacaoJobDasFichas,
  makeCancelarFichasAbandonadas,
  makeExpurgarFichasCanceladas,
} from "@/main/fichas-publica.factory";

// Um só job diário das Fichas: cancela as abandonadas e apaga as canceladas há mais de 90 dias.
export async function POST(request: Request): Promise<Response> {
  if (!makeAutenticacaoJobDasFichas().autorizado(request.headers.get("authorization"))) {
    return new Response("Não autorizado.", { status: 401 });
  }
  const canceladas = await makeCancelarFichasAbandonadas().execute();
  if (!canceladas.ok) return new Response(canceladas.error.message, { status: 502 });
  const expurgadas = await makeExpurgarFichasCanceladas().execute();
  if (!expurgadas.ok) return new Response(expurgadas.error.message, { status: 502 });
  return Response.json({ ...canceladas.value, ...expurgadas.value });
}

export const GET = POST;
