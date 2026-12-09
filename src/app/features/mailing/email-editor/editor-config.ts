/**
 * Configuracao do editor de e-mail (GrapesJS + MJML): cores da marca, documento inicial, blocos e validacao
 * de links. Fica separada do componente para poder ser testada e reaproveitada (templates, campanhas).
 */

export const MARCA = {
  navy: '#0b1b3f',
  teal: '#12a594',
  tealEscuro: '#0e7c70',
  fundo: '#f4f6fa',
  texto: '#111827',
  secundario: '#5b6475',
  borda: '#e3e8f0',
  branco: '#ffffff',
  fonte: "Inter, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
};

/** Fontes oferecidas (as web fonts so carregam em alguns clientes; o resto usa a alternativa da pilha). */
export const FONTES: { nome: string; valor: string }[] = [
  { nome: 'Inter (marca)', valor: MARCA.fonte },
  { nome: 'Arial', valor: 'Arial, Helvetica, sans-serif' },
  { nome: 'Georgia', valor: 'Georgia, "Times New Roman", serif' },
  { nome: 'Verdana', valor: 'Verdana, Geneva, sans-serif' },
  { nome: 'Trebuchet', valor: '"Trebuchet MS", Helvetica, sans-serif' },
];

export const FONTES_WEB: Record<string, string> = {
  Inter: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap',
};

/** Estilo global do e-mail (largura, fundo, fonte e cores). */
export interface EstiloGlobal {
  largura: number;
  fundo: string;
  fonte: string;
  corTexto: string;
  corLinks: string;
}

export const ESTILO_PADRAO: EstiloGlobal = {
  largura: 600,
  fundo: MARCA.fundo,
  fonte: MARCA.fonte,
  corTexto: MARCA.texto,
  corLinks: MARCA.tealEscuro,
};

/** Classe que marca o rodape obrigatorio (nao pode ser removido no editor). */
export const CLASSE_RODAPE = 'nx-rodape';

export function rodapeMjml(): string {
  const link = `color:${MARCA.secundario};text-decoration:underline;`;
  return `<mj-section css-class="${CLASSE_RODAPE}" background-color="${MARCA.fundo}" padding="16px 0 28px">
  <mj-column>
    <mj-text align="center" font-family="${aspas(MARCA.fonte)}" font-size="12px" line-height="1.6" color="${MARCA.secundario}">
      <strong style="color:${MARCA.navy};">{{unidade.nome}}</strong><br>
      Você recebeu este e-mail porque está na lista de contatos da {{unidade.nome}}.<br>
      <a href="{{link.verNoNavegador}}" style="${link}">Ver no navegador</a> &nbsp;·&nbsp;
      <a href="{{link.preferencias}}" style="${link}">Preferências</a> &nbsp;·&nbsp;
      <a href="{{link.descadastro}}" style="${link}">Descadastrar</a>
    </mj-text>
  </mj-column>
</mj-section>`;
}

/**
 * Cabecalho do documento: fonte padrao (mj-all) e cor dos links. Os demais atributos vao explicitos em cada
 * bloco, porque o canvas do editor renderiza cada bloco sem o mj-head (e o e-mail ficaria diferente da tela).
 */
export function cabecaMjml(e: EstiloGlobal = ESTILO_PADRAO): string {
  return `<mj-head>
    <mj-attributes><mj-all font-family="${aspas(e.fonte)}"></mj-all></mj-attributes>
    <mj-style>a { color: ${e.corLinks}; }</mj-style>
  </mj-head>`;
}

/** Fonte dentro de atributo: aspas simples. */
export function aspas(fonte: string): string {
  return fonte.replace(/"/g, "'");
}

/** Atributos explicitos de texto e botao (estilo global aplicado). */
export function atributosTexto(e: EstiloGlobal = ESTILO_PADRAO): string {
  return `font-family="${aspas(e.fonte)}" font-size="15px" line-height="1.6" color="${e.corTexto}"`;
}

export function atributosBotao(e: EstiloGlobal = ESTILO_PADRAO): string {
  return `font-family="${aspas(e.fonte)}" background-color="${MARCA.tealEscuro}" color="#ffffff" border-radius="8px" font-size="15px" font-weight="600" inner-padding="12px 24px"`;
}

/** Documento inicial: um bloco de conteudo nas cores da marca e o rodape obrigatorio. */
export function documentoInicial(): string {
  return `<mjml>
  ${cabecaMjml()}
  <mj-body width="${ESTILO_PADRAO.largura}px" background-color="${ESTILO_PADRAO.fundo}">
    <mj-section padding="20px 0 0"><mj-column><mj-spacer height="4px" container-background-color="${MARCA.teal}"></mj-spacer></mj-column></mj-section>
    <mj-section background-color="#ffffff" padding="24px 16px">
      <mj-column>
        <mj-text font-family="${aspas(MARCA.fonte)}" font-size="24px" font-weight="700" line-height="1.3" color="${MARCA.navy}">Título do e-mail</mj-text>
        <mj-text ${atributosTexto()}>Olá, {{contato.primeiroNome | "Prezado(a)"}}!<br><br>Escreva aqui a sua mensagem. Arraste blocos da esquerda para montar o e-mail.</mj-text>
        <mj-button ${atributosBotao()} href="https://" align="left">Saiba mais</mj-button>
      </mj-column>
    </mj-section>
    ${rodapeMjml()}
  </mj-body>
</mjml>`;
}

export interface BlocoEditor {
  id: string;
  rotulo: string;
  categoria: 'Estrutura' | 'Conteúdo';
  icone: string;
  conteudo: string;
  /** So SUPER_ADMIN (HTML livre). */
  somenteAdmin?: boolean;
}

export function blocos(imagemExemplo: string, e: EstiloGlobal = ESTILO_PADRAO): BlocoEditor[] {
  const texto = (t: string) => `<mj-text ${atributosTexto(e)}>${t}</mj-text>`;
  const titulo = (t: string, tamanho: number) =>
    `<mj-text font-family="${aspas(e.fonte)}" font-size="${tamanho}px" font-weight="700" line-height="1.3" color="${MARCA.navy}">${t}</mj-text>`;
  const coluna = (c: string) => `<mj-column>${c}</mj-column>`;
  const secao = (c: string) =>
    `<mj-section background-color="#ffffff" padding="12px 16px">${c}</mj-section>`;
  const img = `<mj-image src="${imagemExemplo}" alt=""></mj-image>`;
  return [
    {
      id: 'nx-1-coluna',
      rotulo: '1 coluna',
      categoria: 'Estrutura',
      icone: 'crop_landscape',
      conteudo: secao(coluna(texto('Conteúdo da seção'))),
    },
    {
      id: 'nx-2-colunas',
      rotulo: '2 colunas',
      categoria: 'Estrutura',
      icone: 'view_column_2',
      conteudo: secao(coluna(texto('Coluna 1')) + coluna(texto('Coluna 2'))),
    },
    {
      id: 'nx-3-colunas',
      rotulo: '3 colunas',
      categoria: 'Estrutura',
      icone: 'view_week',
      conteudo: secao(
        coluna(texto('Coluna 1')) + coluna(texto('Coluna 2')) + coluna(texto('Coluna 3')),
      ),
    },
    {
      id: 'nx-imagem-texto',
      rotulo: 'Imagem + texto',
      categoria: 'Estrutura',
      icone: 'art_track',
      conteudo: secao(
        `<mj-column width="40%">${img}</mj-column>` +
          `<mj-column width="60%">${titulo('Título', 18)}${texto('Descreva aqui. O texto fica ao lado da imagem no computador e embaixo dela no celular.')}</mj-column>`,
      ),
    },
    {
      id: 'nx-espacador',
      rotulo: 'Espaçador',
      categoria: 'Estrutura',
      icone: 'height',
      conteudo: '<mj-spacer height="24px"></mj-spacer>',
    },
    {
      id: 'nx-divisor',
      rotulo: 'Divisor',
      categoria: 'Estrutura',
      icone: 'horizontal_rule',
      conteudo: `<mj-divider border-width="1px" border-color="${MARCA.borda}"></mj-divider>`,
    },
    {
      id: 'nx-titulo',
      rotulo: 'Título',
      categoria: 'Conteúdo',
      icone: 'title',
      conteudo: titulo('Título', 22),
    },
    {
      id: 'nx-texto',
      rotulo: 'Texto',
      categoria: 'Conteúdo',
      icone: 'notes',
      conteudo: texto('Escreva o seu texto aqui.'),
    },
    { id: 'nx-imagem', rotulo: 'Imagem', categoria: 'Conteúdo', icone: 'image', conteudo: img },
    {
      id: 'nx-botao',
      rotulo: 'Botão',
      categoria: 'Conteúdo',
      icone: 'smart_button',
      conteudo: `<mj-button ${atributosBotao(e)} href="https://">Saiba mais</mj-button>`,
    },
    {
      id: 'nx-redes',
      rotulo: 'Redes sociais',
      categoria: 'Conteúdo',
      icone: 'share',
      conteudo: `<mj-social font-family="${aspas(e.fonte)}" font-size="13px" icon-size="24px" mode="horizontal" align="center">
        <mj-social-element name="instagram" href="https://instagram.com/">Instagram</mj-social-element>
        <mj-social-element name="facebook" href="https://facebook.com/">Facebook</mj-social-element>
        <mj-social-element name="linkedin" href="https://linkedin.com/">LinkedIn</mj-social-element>
        <mj-social-element name="youtube" href="https://youtube.com/">YouTube</mj-social-element>
      </mj-social>`,
    },
    {
      id: 'nx-rodape',
      rotulo: 'Rodapé',
      categoria: 'Conteúdo',
      icone: 'call_to_action',
      conteudo: rodapeMjml(),
    },
    {
      id: 'nx-html',
      rotulo: 'HTML',
      categoria: 'Conteúdo',
      icone: 'code',
      conteudo: '<mj-raw><p>HTML personalizado</p></mj-raw>',
      somenteAdmin: true,
    },
  ];
}

/**
 * Valida o endereco de um link do editor. Aceita http(s) com dominio, mailto:, tel: e variaveis
 * ({{link.descadastro}}). Devolve a mensagem de erro ou null.
 */
export function validarLink(valor: string): string | null {
  const v = (valor ?? '').trim();
  if (!v) return null;
  if (/^\{\{\s*[A-Za-z][\w.]*\s*\}\}$/.test(v)) return null;
  if (/^mailto:/i.test(v)) {
    return /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+(\?.*)?$/i.test(v) ? null : 'E-mail inválido no link.';
  }
  if (/^tel:/i.test(v)) {
    return /^tel:\+?[\d\s().-]{6,20}$/i.test(v) ? null : 'Telefone inválido no link.';
  }
  if (!/^https?:\/\//i.test(v)) return 'Comece com https://, mailto: ou tel:.';
  const semVariaveis = v.replace(/\{\{[^}]*\}\}/g, 'x');
  try {
    const u = new URL(semVariaveis);
    if (!u.hostname.includes('.') && u.hostname !== 'localhost')
      return 'Endereço sem domínio (ex.: site.com.br).';
    if (u.hostname.startsWith('.') || u.hostname.endsWith('.')) return 'Domínio inválido.';
    return null;
  } catch {
    return 'Endereço inválido.';
  }
}

/** Monta a variavel com valor padrao opcional: {{contato.primeiroNome | "Prezado(a)"}}. */
export function montarVariavel(nome: string, padrao?: string | null): string {
  const p = (padrao ?? '').replace(/"/g, '').trim();
  return p ? `{{${nome} | "${p}"}}` : `{{${nome}}}`;
}

/** Traducao dos rotulos do GrapesJS/MJML para o portugues. */
export const I18N_PT = {
  'grapesjs-mjml': {
    category: '',
    panels: {
      buttons: {
        undo: 'Desfazer',
        redo: 'Refazer',
        desktop: 'Computador',
        tablet: 'Tablet',
        mobile: 'Celular',
        import: 'Importar MJML',
      },
      import: { title: 'Importar MJML', button: 'Importar', label: '' },
      export: { title: 'Exportar MJML' },
    },
    components: {
      names: {
        body: 'Corpo',
        button: 'Botão',
        column: 'Coluna',
        oneColumn: '1 coluna',
        twoColumn: '2 colunas',
        threeColumn: '3 colunas',
        divider: 'Divisor',
        group: 'Grupo',
        hero: 'Destaque',
        image: 'Imagem',
        navBar: 'Menu',
        navLink: 'Link do menu',
        section: 'Seção',
        socialGroup: 'Redes sociais',
        socialElement: 'Rede social',
        spacer: 'Espaçador',
        text: 'Texto',
        wrapper: 'Grupo de seções',
        raw: 'HTML',
      },
    },
  },
};
