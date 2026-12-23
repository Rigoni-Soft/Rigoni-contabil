import {
  makeAutenticacaoJobDasFichas,
  makeAvisarPendenciasDasFichas,
} from "@/main/fichas-publica.factory";

export async function POST(request: Request): Promise<Response> {
  if (!makeAutenticacaoJobDasFichas().autorizado(request.headers.get("authorization"))) {
    return new Response("Não autorizado.", { status: 401 });
  }
  const avisadas = await makeAvisarPendenciasDasFichas().execute();
  if (!avisadas.ok) return new Response(avisadas.error.message, { status: 502 });
  return Response.json(avisadas.value);
}

export const GET = POST;
