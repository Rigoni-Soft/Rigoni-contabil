import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Binário do ffmpeg que converte o áudio gravado (docs/adr/0006): fora do bundle; só a versão
  // comprimida (.ffmpeg/ffmpeg.br, gerada no prebuild) entra no trace da rota que o executa (a
  // página da conversa, onde mora a action de envio). O binário bruto do pacote fica de fora.
  serverExternalPackages: ["ffmpeg-static"],
  outputFileTracingIncludes: {
    "/atendimento/\\[id\\]": ["./.ffmpeg/ffmpeg.br"],
  },
  outputFileTracingExcludes: {
    "/atendimento/\\[id\\]": ["./node_modules/ffmpeg-static/ffmpeg*"],
  },
  headers: async () => [
    {
      source: "/ficha/:token",
      headers: [
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
        { key: "Cache-Control", value: "no-store" },
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
      ],
    },
  ],
  experimental: {
    serverActions: { bodySizeLimit: "11mb" },
  },
};

export default nextConfig;
