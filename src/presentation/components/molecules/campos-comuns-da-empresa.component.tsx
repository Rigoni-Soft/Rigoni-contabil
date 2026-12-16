import { CampoDeOpcoes } from "@/presentation/components/molecules/campo-de-opcoes.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";

type ValoresComuns = { porte: string; nomeFantasia: string; telefone: string; email: string };

type CamposComunsDaEmpresaProps = {
  valores: ValoresComuns;
  portes: Array<[valor: string, rotulo: string]>;
  aoMudar: (parcial: Partial<ValoresComuns>) => void;
};

export function CamposComunsDaEmpresa({ valores, portes, aoMudar }: CamposComunsDaEmpresaProps) {
  return (
    <>
      <CampoDeOpcoes
        id="ficha-porte"
        rotulo="Porte"
        value={valores.porte}
        onChange={(evento) => aoMudar({ porte: evento.target.value })}
        placeholder="Escolha"
        opcoes={portes.map(([valor, rotulo]) => ({ valor, rotulo }))}
      />
      <CampoDeTexto
        id="ficha-nome-fantasia"
        rotulo="Nome fantasia"
        maxLength={200}
        value={valores.nomeFantasia}
        onChange={(evento) => aoMudar({ nomeFantasia: evento.target.value })}
      />
      <CampoDeTexto
        id="ficha-telefone"
        rotulo="Telefone"
        type="tel"
        inputMode="tel"
        maxLength={20}
        value={valores.telefone}
        onChange={(evento) => aoMudar({ telefone: evento.target.value })}
      />
      <CampoDeTexto
        id="ficha-email"
        rotulo="E-mail"
        type="email"
        maxLength={254}
        value={valores.email}
        onChange={(evento) => aoMudar({ email: evento.target.value })}
        className="sm:col-span-2"
      />
    </>
  );
}
