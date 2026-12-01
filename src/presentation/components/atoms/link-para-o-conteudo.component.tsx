export const ID_DO_CONTEUDO = "conteudo";

export function LinkParaOConteudo() {
  return (
    <a
      href={`#${ID_DO_CONTEUDO}`}
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:outline-2 focus:outline-offset-2 focus:outline-ring"
    >
      Pular para o conteúdo
    </a>
  );
}
