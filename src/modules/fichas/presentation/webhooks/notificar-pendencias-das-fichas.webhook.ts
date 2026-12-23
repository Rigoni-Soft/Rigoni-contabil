import {
  makeAutenticacaoJobDasFichas,
  makeNotificarPendenciasDasFichas,
} from "@/main/fichas-publica.factory";

export async function POST(request: Request): Promise<Response> {
  if (!makeAutenticacaoJobDasFichas().autorizado(request.headers.get("authorization"))) {
    return new Response("Não autorizado.", { status: 401 });
  }
  const notificadas = await makeNotificarPendenciasDasFichas().execute();
  if (!notificadas.ok) return new Response(notificadas.error.message, { status: 502 });
  return Response.json(notificadas.value, { status: notificadas.value.falhas > 0 ? 500 : 200 });
}

export const GET = POST;
