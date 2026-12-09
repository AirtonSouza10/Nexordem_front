#!/usr/bin/env python3
"""
Gera um subconjunto da fonte Material Symbols Rounded so com os icones usados no projeto.

A fonte completa (pacote npm material-symbols) tem ~5 MB. Este script:
  1. varre src/ atras de palavras que sejam nomes de icone da fonte (mat-icon, icone: '...', etc.);
  2. remove do GSUB as ligaduras que nao serao usadas;
  3. fixa os eixos wght=400, GRAD=0, opsz=24 (mantem FILL 0..1 para icones preenchidos);
  4. grava public/assets/fonts/material-symbols-rounded.woff2.

Rode sempre que usar um icone novo:  npm run icones
Requer: pip install fonttools brotli
"""
import pathlib
import re
import sys

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ORIGEM = RAIZ / 'node_modules/material-symbols/material-symbols-rounded.woff2'
DESTINO = RAIZ / 'public/assets/fonts/material-symbols-rounded.woff2'
# icones usados fora do codigo-fonte varrido (ex.: montados em tempo de execucao)
EXTRAS = {'menu', 'menu_open', 'close', 'search', 'logout', 'person', 'settings', 'expand_more',
          'expand_less', 'chevron_left', 'chevron_right', 'check', 'check_circle', 'error', 'warning',
          'info', 'help', 'add', 'edit', 'delete', 'more_vert', 'upload', 'download', 'image'}


def palavras_usadas() -> set[str]:
    palavras = set(EXTRAS)
    for arq in (RAIZ / 'src').rglob('*'):
        if arq.suffix in {'.ts', '.html'} and not arq.name.endswith('.spec.ts'):
            palavras.update(re.findall(r'[a-z][a-z0-9_]{1,40}', arq.read_text(encoding='utf-8')))
    return palavras


def main() -> int:
    fonte = TTFont(ORIGEM, lazy=False)
    gsub = fonte['GSUB'].table
    usados = palavras_usadas()

    # nome do glifo de ligadura -> nome do icone (o glifo leva o nome do icone)
    mantidos: set[str] = set()
    for lookup in gsub.LookupList.Lookup:
        for st in lookup.SubTable:
            alvo = st.ExtSubTable if lookup.LookupType == 7 else st
            if not hasattr(alvo, 'ligatures'):
                continue
            for primeiro, ligs in list(alvo.ligatures.items()):
                filtradas = [l for l in ligs if l.LigGlyph.split('.')[0] in usados]
                mantidos.update(l.LigGlyph for l in filtradas)
                if filtradas:
                    alvo.ligatures[primeiro] = filtradas
                else:
                    del alvo.ligatures[primeiro]

    opcoes = subset.Options()
    opcoes.flavor = 'woff2'
    opcoes.layout_features = ['liga', 'rlig', 'calt', 'ccmp']
    opcoes.notdef_outline = True
    sub = subset.Subsetter(opcoes)
    texto = 'abcdefghijklmnopqrstuvwxyz0123456789_'
    sub.populate(text=texto, glyphs=sorted(mantidos))
    sub.subset(fonte)

    eixos = {a.axisTag for a in fonte['fvar'].axes}
    fixos = {k: v for k, v in {'wght': 400, 'GRAD': 0, 'opsz': 24}.items() if k in eixos}
    fonte = instancer.instantiateVariableFont(fonte, fixos)

    DESTINO.parent.mkdir(parents=True, exist_ok=True)
    fonte.flavor = 'woff2'
    fonte.save(DESTINO)
    print(f'{len(mantidos)} icones -> {DESTINO.relative_to(RAIZ)} ({DESTINO.stat().st_size // 1024} KB)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
