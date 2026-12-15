import { Caixa, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";

type PublicoTemplateProps = { marca: string; titulo: string; children: React.ReactNode };

export function PublicoTemplate({ marca, titulo, children }: PublicoTemplateProps) {
  return (
    <Caixa como="main" className="min-h-dvh w-full bg-background px-4 py-6 sm:px-6 sm:py-10">
      <Pilha espaco={6} className="mx-auto w-full max-w-2xl">
        <Pilha espaco={1}>
          <Texto variante="apoio" className="font-semibold">
            {marca}
          </Texto>
          <Texto como="h1" variante="marca" className="text-balance">
            {titulo}
          </Texto>
        </Pilha>
        {children}
      </Pilha>
    </Caixa>
  );
}
