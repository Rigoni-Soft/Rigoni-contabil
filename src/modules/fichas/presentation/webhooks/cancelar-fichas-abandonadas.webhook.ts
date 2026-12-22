import {
  makeAutenticacaoJobDasFichas,
  makeCancelarFichasAbandonadas,
} from "@/main/fichas-publica.factory";

export async function POST(request: Request): Promise<Response> {
  if (!makeAutenticacaoJobDasFichas().autorizado(request.headers.get("authorization"))) {
    return new Response("Não autorizado.", { status: 401 });
  }
  const canceladas = await makeCancelarFichasAbandonadas().execute();
  if (!canceladas.ok) return new Response(canceladas.error.message, { status: 502 });
  return Response.json(canceladas.value);
}

export const GET = POST;
