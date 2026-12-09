import { Caixa } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { DadosEmLista } from "@/presentation/components/molecules/dados-em-lista.component";
import { escopoDoUsuario } from "@/shared/kernel/escopo-do-usuario";
import { PAPEL_LABEL } from "@/shared/kernel/papeis";

type PerfilDaContaProps = {
  nome: string;
  email: string;
  papel: string;
  setor: string;
  setorRotulo: string;
  avatar?: React.ReactNode;
  formulario: React.ReactNode;
};

export function PerfilDaConta({
  nome,
  email,
  papel,
  setor,
  setorRotulo,
  avatar,
  formulario,
}: PerfilDaContaProps) {
  const dados = [
    { rotulo: "Nome", valor: nome },
    { rotulo: "E-mail", valor: email },
    { rotulo: "Papel", valor: PAPEL_LABEL[papel] ?? papel },
    { rotulo: "Setor", valor: escopoDoUsuario({ papel, setor, setorRotulo }).rotulo },
  ];

  return (
    <>
      {avatar}
      <DadosEmLista dados={dados} className="mb-8 border-t border-border pt-8" />
      <Caixa
        como="section"
        aria-labelledby="trocar-senha-titulo"
        className="border-t border-border pt-8"
      >
        <Texto variante="subtitulo" como="h2" id="trocar-senha-titulo" className="mb-2">
          Trocar senha
        </Texto>
        <Texto variante="apoio" className="mb-6">
          Defina uma nova senha para sua conta.
        </Texto>
        {formulario}
      </Caixa>
    </>
  );
}
