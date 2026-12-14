import {
  makeAutenticacaoJobDasFichas,
  makeCancelarFichasAbandonadas,
} from "@/main/fichas-publica.factory";

export async function POST(request: Request): Promise<Response> {
  if (!makeAutenticacaoJobDasFichas().autorizado(request.headers.get("authorization"))) {
    return new Response("Não autorizado.", { status: 401 });
  }
  const resultado = await makeCancelarFichasAbandonadas().execute();
  return resultado.ok
    ? Response.json(resultado.value)
    : new Response(resultado.error.message, { status: 502 });
}

export const GET = POST;
