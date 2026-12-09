import { Caixa } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";

type ListaComAnuncioProps = {
  refDaLista: React.Ref<HTMLDivElement>;
  mensagem: string;
  rotulo?: string;
  children: React.ReactNode;
};

export function ListaComAnuncio({
  refDaLista,
  mensagem,
  rotulo = "Lista de usuários",
  children,
}: ListaComAnuncioProps) {
  return (
    <>
      <Caixa
        ref={refDaLista}
        role="group"
        aria-label={rotulo}
        tabIndex={-1}
        className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {children}
      </Caixa>
      <Texto variante="somenteLeitor" role="status">
        {mensagem}
      </Texto>
    </>
  );
}
