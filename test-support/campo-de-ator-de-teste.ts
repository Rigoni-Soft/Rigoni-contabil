import type { CampoDeAtorProps } from "@/presentation/components/molecules/campo-de-ator.component";

export function campoDeAtorDeTeste(sobrescritas: Partial<CampoDeAtorProps> = {}): CampoDeAtorProps {
  return {
    termo: "",
    onTermoChange: () => {},
    onKeyDown: () => {},
    onAbrir: () => {},
    onFechar: () => {},
    aberta: true,
    buscando: false,
    orientacao: "",
    opcoes: [],
    temMais: false,
    indiceAtivo: null,
    onDestacar: () => {},
    onEscolher: () => {},
    escolhido: null,
    onRemover: () => {},
    idCampo: "campo",
    idLista: "lista",
    idOpcao: (indice) => `opcao-${indice}`,
    ...sobrescritas,
  };
}
