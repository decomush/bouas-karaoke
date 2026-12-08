# The Boua Karaokê

Site para celular onde os clientes do The Boua buscam músicas do karaokê e anotam o código.

- **Busca** por música, artista ou código, sem ligar para acentos.
- **Filtros** Nacionais / Internacionais e **Minha lista** (favoritas salvas só no celular).
- **Português e inglês** (botão PT / EN).

## De onde vêm as músicas

Dos dois PDFs do catálogo no Google Drive (`scripts/fontes.env`). Todo dia às 6h (Brasília),
o GitHub Actions baixa os PDFs, gera `data/songs.json` e publica se algo mudou.
Para atualizar na hora: aba **Actions** → *Atualizar lista de músicas* → **Run workflow**.

Rodar à mão (precisa de `pdftotext`, do pacote poppler-utils):

```
python3 scripts/parse_pdfs.py NACIONAL.pdf INTERNACIONAL.pdf data/songs.json
```

## Publicação

GitHub Pages, servindo a raiz do branch `main`.
