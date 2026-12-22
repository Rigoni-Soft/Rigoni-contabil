import {
  makeAutenticacaoJobDasFichas,
  makeExpurgarFichasCanceladas,
} from "@/main/fichas-publica.factory";

export async function POST(request: Request): Promise<Response> {
  if (!makeAutenticacaoJobDasFichas().autorizado(request.headers.get("authorization"))) {
    return new Response("Não autorizado.", { status: 401 });
  }
  const expurgadas = await makeExpurgarFichasCanceladas().execute();
  if (!expurgadas.ok) return new Response(expurgadas.error.message, { status: 502 });
  return Response.json(expurgadas.value);
}

export const GET = POST;
