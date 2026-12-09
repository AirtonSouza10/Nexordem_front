import type Quill from 'quill';

/** Nomes em portugues para os botoes da barra do Quill, que vem sem rotulo para leitor de tela. */
const ROTULOS: Record<string, string> = {
  bold: 'Negrito',
  italic: 'Itálico',
  underline: 'Sublinhado',
  strike: 'Tachado',
  link: 'Inserir link',
  blockquote: 'Citação',
  clean: 'Limpar formatação',
  image: 'Inserir imagem',
  'list-ordered': 'Lista numerada',
  'list-bullet': 'Lista com marcadores',
  header: 'Estilo do parágrafo',
  align: 'Alinhamento',
  color: 'Cor do texto',
  background: 'Cor de fundo',
  size: 'Tamanho do texto',
};

/** Da nome acessivel aos botoes e seletores da barra de ferramentas do editor. */
export function rotularBarraQuill(quill: Quill): void {
  const barra = quill.getModule('toolbar') as { container?: HTMLElement } | undefined;
  const raiz = barra?.container;
  if (!raiz) return;
  raiz.querySelectorAll<HTMLElement>('button, .ql-picker-label').forEach((el) => {
    if (el.getAttribute('aria-label')) return;
    const formato = [...(el.closest('.ql-picker') ?? el).classList]
      .find((c) => c.startsWith('ql-') && c !== 'ql-picker')
      ?.slice(3);
    const valor = el.getAttribute('value');
    const chave = formato && valor ? `${formato}-${valor}` : formato;
    const rotulo = (chave && ROTULOS[chave]) ?? (formato && ROTULOS[formato]);
    if (rotulo) el.setAttribute('aria-label', rotulo);
  });
}
