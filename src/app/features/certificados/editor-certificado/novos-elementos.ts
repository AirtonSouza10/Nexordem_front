/**
 * Elementos novos do painel "Adicionar": tamanhos e estilos iniciais pensados para A4, centralizados na pagina.
 */
import { DesignCertificado, ElementoCertificado } from '../render/design-certificado';
import { novoId } from './estado-editor';

export type ItemAdicionar =
  | 'titulo'
  | 'texto'
  | 'nome'
  | 'certificado-texto'
  | 'imagem'
  | 'logotipo'
  | 'qrcode'
  | 'assinatura'
  | 'assinaturas'
  | 'retangulo'
  | 'elipse'
  | 'linha'
  | 'moldura'
  | 'programacao'
  | 'codigo';

export interface OpcaoAdicionar {
  item: ItemAdicionar;
  rotulo: string;
  icone: string;
  grupo: 'Textos' | 'Imagens' | 'Assinaturas' | 'Formas' | 'Evento';
}

export const OPCOES_ADICIONAR: OpcaoAdicionar[] = [
  { item: 'titulo', rotulo: 'Título', icone: 'title', grupo: 'Textos' },
  { item: 'texto', rotulo: 'Texto', icone: 'notes', grupo: 'Textos' },
  { item: 'nome', rotulo: 'Nome em destaque', icone: 'badge', grupo: 'Textos' },
  {
    item: 'certificado-texto',
    rotulo: 'Texto do certificado',
    icone: 'description',
    grupo: 'Textos',
  },
  { item: 'codigo', rotulo: 'Código de validação', icone: 'pin', grupo: 'Textos' },
  { item: 'imagem', rotulo: 'Imagem', icone: 'image', grupo: 'Imagens' },
  { item: 'logotipo', rotulo: 'Logotipo', icone: 'verified', grupo: 'Imagens' },
  { item: 'qrcode', rotulo: 'QR code', icone: 'qr_code_2', grupo: 'Imagens' },
  { item: 'assinatura', rotulo: 'Uma assinatura', icone: 'draw', grupo: 'Assinaturas' },
  { item: 'assinaturas', rotulo: 'Todas as assinaturas', icone: 'groups', grupo: 'Assinaturas' },
  { item: 'retangulo', rotulo: 'Retângulo', icone: 'crop_square', grupo: 'Formas' },
  { item: 'elipse', rotulo: 'Círculo', icone: 'circle', grupo: 'Formas' },
  { item: 'linha', rotulo: 'Linha', icone: 'horizontal_rule', grupo: 'Formas' },
  { item: 'moldura', rotulo: 'Moldura pronta', icone: 'filter_frames', grupo: 'Formas' },
  { item: 'programacao', rotulo: 'Programação do evento', icone: 'event_note', grupo: 'Evento' },
];

/** Logotipos cadastrados que podem entrar no certificado. */
export const LOGOTIPOS: { chave: string; rotulo: string }[] = [
  { chave: 'unidade.logo', rotulo: 'Logotipo da unidade' },
  { chave: 'unidade.logoFundoEscuro', rotulo: 'Logotipo para fundo escuro' },
  { chave: 'unidade.simbolo', rotulo: 'Símbolo da unidade' },
  { chave: 'unidade.logoMonocromatico', rotulo: 'Logotipo monocromático' },
  { chave: 'sistema.logo', rotulo: 'Logotipo do sistema' },
  { chave: 'evento.parceiros', rotulo: 'Parceiros do evento (todos)' },
];

/**
 * Cria o elemento centralizado na pagina. `extra`: arquivo da imagem ("arquivo:id"), chave do logotipo ou da
 * moldura, numero da assinatura.
 */
export function criarElemento(
  item: ItemAdicionar,
  design: DesignCertificado,
  extra?: string | number,
): ElementoCertificado {
  const { largura: W, altura: H } = design.pagina;
  const centro = (w: number, h: number, y?: number) => ({
    x: round((W - w) / 2),
    y: round(y ?? (H - h) / 2),
    largura: w,
    altura: h,
  });
  const base = { fonte: 'Montserrat', cor: '#1f2a44', alinhamento: 'centro' as const };
  switch (item) {
    case 'titulo':
      return {
        id: novoId('texto'),
        tipo: 'texto',
        ...centro(Math.min(200, W - 40), 20),
        props: {
          ...base,
          texto: 'CERTIFICADO',
          fonte: 'Playfair Display',
          tamanho: 36,
          peso: 700,
          vertical: 'meio',
          espacamento: 0.12,
          quebrar: false,
        },
      };
    case 'texto':
      return {
        id: novoId('texto'),
        tipo: 'texto',
        ...centro(Math.min(180, W - 40), 14),
        props: { ...base, texto: 'Novo texto', tamanho: 14, cor: '#374151', vertical: 'meio' },
      };
    case 'nome':
      return {
        id: novoId('nome'),
        tipo: 'texto',
        nome: 'Nome do participante',
        ...centro(Math.min(220, W - 40), 24),
        props: {
          ...base,
          texto: '{{participante.nome}}',
          fonte: 'Great Vibes',
          tamanho: 44,
          vertical: 'meio',
          entrelinha: 1.1,
          ajuste: 'reduzir',
          tamanhoMinimo: 20,
          quebrar: false,
          espacoPalavras: 0.12,
        },
      };
    case 'certificado-texto':
      return {
        id: novoId('corpo'),
        tipo: 'texto',
        nome: 'Texto do certificado',
        ...centro(Math.min(220, W - 40), 30),
        props: {
          ...base,
          texto: '{{certificado.texto}}',
          fonte: 'EB Garamond',
          tamanho: 13,
          cor: '#374151',
          vertical: 'meio',
          entrelinha: 1.45,
          ajuste: 'reduzir',
          tamanhoMinimo: 9,
        },
      };
    case 'codigo':
      return {
        id: novoId('codigo'),
        tipo: 'texto',
        nome: 'Código de validação',
        ...centro(90, 8, H - 22),
        props: {
          ...base,
          texto: 'Código: {{certificado.codigo}}',
          tamanho: 8,
          cor: '#6b7280',
          vertical: 'meio',
        },
      };
    case 'imagem':
      return {
        id: novoId('imagem'),
        tipo: 'imagem',
        ...centro(50, 35),
        props: { arquivo: String(extra ?? ''), ajuste: 'conter' },
      };
    case 'logotipo':
      return {
        id: novoId('logotipo'),
        tipo: 'logotipo',
        nome: LOGOTIPOS.find((l) => l.chave === extra)?.rotulo,
        ...centro(extra === 'evento.parceiros' ? 120 : 45, 18, 14),
        props: { chave: String(extra ?? 'unidade.logo'), ajuste: 'conter' },
      };
    case 'qrcode':
      return {
        id: novoId('qrcode'),
        tipo: 'qrcode',
        nome: 'QR code de validação',
        x: W - 42,
        y: H - 42,
        largura: 24,
        altura: 24,
        props: { conteudo: '{{certificado.urlValidacao}}', cor: '#111827' },
      };
    case 'assinatura':
      return {
        id: novoId('assinatura'),
        tipo: 'assinatura',
        ...centro(70, 30, H - 60),
        props: {
          ...base,
          indice: Number(extra ?? 1),
          tamanho: 9,
          mostrarImagem: true,
          mostrarCargo: true,
        },
      };
    case 'assinaturas':
      return {
        id: novoId('assinaturas'),
        tipo: 'assinaturas',
        nome: 'Assinaturas do evento',
        ...centro(Math.min(200, W - 40), 32, H - 60),
        props: { ...base, tamanho: 9, mostrarImagem: true, mostrarCargo: true },
      };
    case 'retangulo':
      return {
        id: novoId('forma'),
        tipo: 'forma',
        ...centro(60, 30),
        props: { forma: 'retangulo', preenchimento: '#e5e7eb', raio: 2 },
      };
    case 'elipse':
      return {
        id: novoId('forma'),
        tipo: 'forma',
        ...centro(30, 30),
        props: { forma: 'elipse', preenchimento: '#e5e7eb' },
      };
    case 'linha':
      return {
        id: novoId('forma'),
        tipo: 'forma',
        ...centro(100, 0),
        props: { forma: 'linha', borda: '#b08d57', espessura: 0.4 },
      };
    case 'moldura':
      return {
        id: novoId('moldura'),
        tipo: 'moldura',
        nome: 'Moldura',
        x: 0,
        y: 0,
        largura: W,
        altura: H,
        travado: true,
        props: { chave: String(extra ?? 'classica'), cor: '#b08d57' },
      };
    case 'programacao':
      return {
        id: novoId('programacao'),
        tipo: 'programacao',
        nome: 'Programação do evento',
        ...centro(W - 50, Math.min(110, H - 70)),
        props: {
          fonte: 'Montserrat',
          tamanho: 9,
          cor: '#1f2a44',
          corCabecalho: '#1f2a44',
          corTextoCabecalho: '#ffffff',
          corLinhas: '#e5e7eb',
        },
      };
  }
}

function round(v: number): number {
  return Math.round(v * 10) / 10;
}
