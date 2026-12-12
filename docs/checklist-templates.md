# Checklist de teste manual: templates de e-mail e certificados

Para conferir na sua máquina depois de subir o backend e o front da branch `claude/project-thread-fp54g1`.
Antes de começar: rode as migrations (até a V30) e instale o Chromium do backend
(`npx playwright@1.63.0 install --with-deps chromium-headless-shell`, ou aponte `CHROMIUM_PATH`).
Use um evento publicado, já iniciado, com algumas inscrições confirmadas e presença marcada.

Marque cada item com `[x]` ao conferir.

## 1. Rodar os testes que não rodam no ambiente da Claude

- [ ] `./mvnw verify` (inclui os testes de integração com Testcontainers e Mailpit; precisa de Docker).
- [ ] No front: `npm run certificado:render:verificar` diz "Pacote do render em dia".

## 2. Variáveis

- [ ] Em um modelo de e-mail, digite `{{participante.nomee}}` e tente salvar: aparece o aviso e o salvamento é bloqueado.
- [ ] O diálogo de variáveis mostra os grupos e as formatações (`data`, `maiusculas`, `horas`, valor padrão).
- [ ] `{{evento.dataInicio | data:"dd/MM/yyyy"}}` sai como `07/12/2026` na prévia.

## 3. E-mails automáticos do evento (aba E-mails)

- [ ] Cada finalidade mostra a origem (Padrão do sistema, Padrão da unidade ou Personalizado para este evento).
- [ ] Desligar uma finalidade: ela fica cinza e o e-mail não sai.
- [ ] O olho abre a prévia com uma inscrição real do evento.
- [ ] "Personalizar para este evento" abre o editor; ao salvar, a origem muda para "Personalizado para este evento".
- [ ] No editor: adicione o bloco "Cartão do evento" e um bloco com "Exibir só se…" (por exemplo, link da transmissão).
- [ ] "Enviar teste" chega no Mailpit, com o HTML abaixo de ~100 KB e boa aparência no Gmail e no Outlook.
- [ ] "Voltar ao padrão" (menu ⋮) volta para o padrão da unidade ou do sistema.
- [ ] Faça uma inscrição real e confira que chega a confirmação com o template certo e o QR code.
- [ ] Um e-mail automático de um evento sem nada personalizado continua chegando como antes.

## 4. Modelos de e-mail e campanhas

- [ ] `/modelos-email`: a galeria mostra os templates de fábrica (Institucional e Moderno) e os da unidade.
- [ ] O relatório de migração dos modelos antigos lista o que foi copiado; os modelos antigos continuam guardados.
- [ ] Nova campanha do evento: escolher um template na galeria, editar em tela cheia, revisar a prévia e enviar
      (ou agendar).

## 5. Editor de certificado

- [ ] `/modelos-certificado` → "Novo modelo" a partir de um modelo de fábrica: abre o editor.
- [ ] Arrastar, redimensionar e girar um elemento; as guias e as medidas aparecem.
- [ ] Selecionar vários (Shift ou retângulo) e alinhar/distribuir.
- [ ] Desfazer e refazer (Ctrl+Z / Ctrl+Y) várias vezes.
- [ ] Camadas: mudar a ordem, travar e esconder.
- [ ] Texto com negrito no meio e uma variável; nome longo com "Reduzir para caber" (troque os dados de exemplo
      para um nome bem longo).
- [ ] Logotipo da unidade, QR code, assinaturas, moldura pronta com a cor da paleta e programação no verso.
- [ ] Enviar uma fonte própria (aceitando a licença) e usar em um texto.
- [ ] Regra "Exibir só se…" num elemento: some na prévia quando a condição não vale.
- [ ] "Prévia em PDF": o PDF sai igual ao que se vê no editor.
- [ ] Salvar cria uma versão; em "Versões", abrir e restaurar uma anterior.
- [ ] Só com o teclado: Tab chega aos elementos da página, as setas movem (Shift = 10 mm), Delete exclui.
- [ ] No celular: dá para ver o modelo e trocar os textos.

## 6. Certificados do evento (aba Certificados)

- [ ] Cada tipo (Participantes, Palestrantes, Organização e equipe) mostra a miniatura, o nome e a origem.
- [ ] "Trocar" abre a galeria (editor visual e, na outra aba, os modelos HTML avançados).
- [ ] "Pré-visualizar" abre o PDF com dados de uma pessoa do evento.
- [ ] "Personalizar para este evento" cria a cópia "Modelo · Evento" e abre o editor; a seta de voltar retorna à
      aba Certificados do evento.
- [ ] Na cópia, coloque o banner ou um logotipo de parceiro e salve.
- [ ] "Voltar ao modelo da unidade" pede confirmação e volta para o modelo de origem.
- [ ] O aviso "Certificados já emitidos não mudam…" aparece no fim dos cartões.
- [ ] Emitir em lote: a barra de progresso anda e todos saem com o modelo do seu tipo.
- [ ] Baixe um certificado emitido, troque o modelo e baixe de novo: o PDF emitido é o mesmo (mesmo hash na
      validação pública).
- [ ] Reemitir um certificado: o novo sai com o modelo atual e o anterior fica "substituído".
- [ ] A validação pública (`/validar/{codigo}`) continua funcionando para certificados antigos e novos.

## 7. Modelos antigos de certificado

- [ ] Um modelo antigo com imagem de fundo aparece convertido no painel "Modelos antigos" de `/modelos-certificado`,
      com a porcentagem de semelhança e os avisos.
- [ ] "Abrir versão do editor" mostra o mesmo fundo e os campos nas mesmas posições.
- [ ] Um evento que usa o modelo antigo continua emitindo igual; na aba Certificados aparece "Usar" para trocar pela
      versão do editor.
- [ ] Modelos HTML continuam emitindo como antes (aparecem como "HTML (avançado)").

## 8. Permissões e auditoria

- [ ] Um gestor de outra unidade não vê nem edita os templates e as cópias de eventos desta unidade.
- [ ] Alguém da organização do evento (não gestor) vê a prévia, mas não personaliza.
- [ ] Em `/auditoria`: aparecem criar, alterar, restaurar versão, personalizar, voltar ao modelo e a conversão dos
      modelos antigos.

## 9. Desempenho

- [ ] Emita 300 certificados num evento de teste e anote o tempo (aqui: 4 a 7,5 s, dependendo do modelo, com
      `CERTIFICADO_EMISSAO_PARALELO=3`).
