# Career Circles Optimizer

Site de demonstração do projeto final de **Pesquisa Operacional Aplicada (UFABC), Grupo 1**: um modelo de **Programação Linear Inteira Binária** que distribui 16 participantes do programa Career Circles entre 5 caminhos de carreira com 15 vagas.

O site resolve o **mesmo modelo do Excel Solver** no navegador, de forma exata, e mostra cenário, modelagem passo a passo, configuração do Solver, resultado, análise crítica e sensibilidade.

- Especificação completa, erros corrigidos e números de aceitação: [SPEC.md](SPEC.md)
- Planilha, relatório, slides e vídeo: links na página **Portfólio** do site.

## Rodar localmente

```bash
npm install
npm run dev      # servidor de desenvolvimento
npm test         # confere os números contra o Solver
npm run build    # gera dist/
```

## Estrutura

| Arquivo | Conteúdo |
|---|---|
| `src/data.js` | Dados da planilha: participantes, objetivos, parâmetros, cenários e links |
| `src/model.js` | Score, elegibilidade e solver exato (fluxo de custo mínimo) |
| `src/main.js` | Páginas e interface |
| `tests/model.test.mjs` | Testes com os resultados do Excel Solver |

## Publicação

Cada push na branch `main` publica o site no GitHub Pages pelo workflow `.github/workflows/deploy.yml` (Settings → Pages → Source: **GitHub Actions**).

Dados simulados para fins didáticos.
