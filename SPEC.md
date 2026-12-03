# SPEC — Career Circles Optimizer (site de demonstração)

Documento de especificação para qualquer pessoa (ou agente de IA) **reproduzir, corrigir ou evoluir** o site do projeto Career Circles da disciplina de Pesquisa Operacional Aplicada (UFABC, Grupo 1). Ele lista os erros encontrados no site antigo (Lovable), o modelo matemático exato, os dados e os **números de aceitação** que qualquer versão do site precisa reproduzir, porque são os mesmos do Excel Solver.

> Regra de ouro: **o site é uma vitrine do modelo do Excel.** Qualquer número exibido precisa bater com a planilha `Career_Circles_Modelo_Principal_Revisado_v2.xlsx`. Se divergir, o site está errado.

---

## 1. Comentários da professora que o site precisa responder

| Comentário | Onde o site responde |
|---|---|
| "Não consigo ver o cenário definido" | Visão geral: contexto, os 5 caminhos, as vagas e o objetivo |
| "Não tem o modelo matemático" | Página Modelo matemático: passos 1 a 9 em KaTeX |
| "Dizem que usam inteiro, mas não consigo ver" | Passo 5 (variável binária) e R4; quadro "Por que é Programação Linear INTEIRA?" |
| "FO, variáveis, restrições e o que significam" | Passos 5, 6 e 7 com tabela "Restrição / Significado / Solver" |
| "Limites laterais e o que significam" | Passo 8 |
| "Como rodam? Onde está o Excel? O Solver?" | Página Excel e Solver: link, configuração célula a célula, passo a passo e mapa das abas |
| "Análise crítica do ótimo e da decisão final" | Página Otimização: análise crítica, quem ficou de fora, ótimos alternativos e aplicação prática |
| "Interpretem cada restrição do resultado" | Tabela "Interpretação de cada restrição no ótimo" (folgas calculadas ao vivo) |

---

## 2. Erros encontrados no site antigo (career-circle-compass.lovable.app)

**Críticos (números errados ou incoerentes com o Solver)**
1. **Visão geral e Parâmetros mostravam dados antigos** (pesos, vagas e totais de uma versão anterior), divergentes da planilha v2.
2. **Interesse mínimo exibido como 5** em vez de 1. Com I_min = 5 só 7 de 16 seriam atendidos; o modelo usa I_min = 1 (o filtro só exclui quem tem interesse zero).
3. **Resultado não batia com o Solver**: o site precisa mostrar 15/16 alocados, custo 217,0 e Z = 1.917,0 no cenário-base.
4. **Cenários com totais inconsistentes** com a aba 09_RESULTADOS_OTIMOS.
5. **Comparação enganosa de cenários**: custo menor em S1/S5 aparecia como "melhor", quando esses cenários atendem menos pessoas.

**Faltando (exigido pela professora)**
6. Modelo matemático formal (FO, variáveis, restrições, limites laterais) com significado.
7. Evidência de que o modelo é **inteiro/binário**.
8. Página do **Excel/Solver** com link da planilha e configuração.
9. **Análise crítica** do ótimo, interpretação de cada restrição (ativa ou com folga) e ótimos alternativos.
10. **Sensibilidade**: ±1 vaga por caminho, interesse mínimo e penalidade P.
11. **Portfólio** com as Etapas 1 a 4, links para relatório, slides, planilha, vídeo e o artigo de referência.

**UX**
12. Visual genérico, sem hierarquia; tabelas longas sem destaque; sem versão mobile utilizável.
13. Parâmetros editáveis sem "Restaurar dados originais".

---

## 3. Modelo (idêntico ao Excel)

**Índices:** i ∈ {1..16} participantes; j ∈ {1..5} = Mentee, Mentor, Líder CC, Training Path, Project Marketplace.

**Parâmetros:** I_ij interesse 0–5; A_ij alinhamento 0–100 (pelo objetivo prioritário); R_ij pré-requisito 0/1; D_i disponibilidade; O_j janela aberta (Marketplace só no Ciclo 1); pesos 0,50/0,35/0,15; I_min = 1; V = [4, 2, 2, 5, 2]; P = 1.700.

**Score e custo:**
`S_ij = ROUND(0,50·20·I_ij + 0,35·A_ij + 0,15·100·R_ij ; 1)` (arredondamento *half-up*, como o ROUND do Excel) e `C_ij = 100 − S_ij`.

**Elegibilidade:** `E_ij = 1` se `I_ij ≥ I_min`, `R_ij = 1`, `D_i = 1` e `O_j = 1`; senão 0.

**Variável:** `x_ij ∈ {0,1}` (80 variáveis, B46:F61).

**FO:** `min Z = Σ C_ij x_ij + P · Σ_i (1 − Σ_j x_ij)`; forma equivalente `max W = Σ (P − C_ij) x_ij`, com `W = 16P − Z`.

**Restrições:** R1 `Σ_j x_ij ≤ 1`; R2 `Σ_i x_ij ≤ V_j`; R3 `x_ij ≤ E_ij`; R4 `x_ij ∈ {0,1}`.
**Limites laterais:** `0 ≤ x_ij ≤ 1`, inteiro.

**Solver:** objetivo `$B$70` Mín.; variáveis `$B$46:$F$61`; `$G$46:$G$61 <= 1`; `$B$62:$F$62 <= $B$63:$F$63`; `$B$46:$F$61 <= $B$26:$F$41`; `$B$46:$F$61 = bin`; LP Simplex; não negativas.

**No site:** resolvido de forma exata como fluxo de custo mínimo (matriz totalmente unimodular), custos ×10 para trabalhar com inteiros. Ver `src/model.js`.

---

## 4. Números de aceitação (testes automáticos em `tests/model.test.mjs`)

**Cenário-base S0**
- 51 pares elegíveis de 80; CC012 indisponível (5 bloqueados).
- Exemplo: CC002 × Mentor → S = 81,3, C = 18,7.
- **15/16 alocados, custo 217,0, Z = 1.917,0, W = 25.283,0**; todas as vagas lotadas.
- Ótimo alternativo: CC002 e CC010 trocam Mentor/Mentee (mesmo Z).

**Cenários**

| Cenário | Mudança | Alocados | Custo | Z |
|---|---|---|---|---|
| S0 | Base | 15 | 217,0 | 1.917,0 |
| S1 | Mentee 2, Mentor 1 | 12 | 151,0 | 6.951,0 |
| S2 | Training 9 | 15 | 217,0 | 1.917,0 |
| S3 | Ciclo 2 (Marketplace fechado) | 13 | 202,8 | 5.302,8 |
| S4 | Pesos 0,60/0,25/0,15 | 15 | 203,5 | 1.903,5 |
| S5 | Vagas 3,1,1,3,0 | 8 | 79,1 | 13.679,1 |

**Sensibilidade**
- I_min 1..5 → 15, 15, 15, 13, 7 alocados.
- +1 vaga: Δcusto −5,2 (Mentee), 0 (Mentor), **−9,8 (Líder CC)**, 0 (Training), −4,8 (Marketplace).
- −1 vaga em qualquer caminho → 14/16.
- P ≥ 40 já garante cobertura máxima.

---

## 5. Páginas

O site é organizado por quem usa (estudo de UX: colaborador, coordenação, avaliação).

**Início** — contexto, KPIs, os 5 caminhos e três entradas: "Sou colaborador", "Sou da coordenação", "Quero ver o método".

**Para o colaborador**
- **Meu próximo passo** — seletor de participante; caminho indicado com o *encaixe* S (0–100) decomposto nos três pesos; quando não é a 1ª opção, explica a disputa sem expor colegas ("N vagas, M pessoas com a mesma 1ª opção") e diz se a pessoa seria a próxima indicação com +1 vaga (calculado resolvendo o modelo); encaixe em todos os caminhos com o motivo de inelegibilidade; ações Aceitar / Quero conversar; linha do tempo do ciclo. O custo C = 100 − S só aparece na área técnica.

**Para a coordenação**
- **Painel do ciclo** — KPIs, quadro com as indicações por caminho (1ª opção ou não, clique abre a tela da pessoa), alertas gerados pelo modelo (sem indicação, caminhos disputados, ótimo alternativo) e simulador "E se eu mudar uma vaga?" que reotimiza ao vivo (±1 vaga por caminho).

**Como o modelo decide** (avaliação)
1. Participantes · 2. Parâmetros (editáveis, cenário Personalizado, Restaurar) · 3. Modelo matemático (passos 1–9) · 4. Compatibilidade · 5. Excel e Solver · 6. Otimização e análise crítica · 7. Cenários e sensibilidade · 8. Portfólio.

Seletor de cenário global (S0–S5 e Personalizado) vale para todas as telas; roteamento por hash; `localStorage` só para parâmetros personalizados (try/catch). Visual: fundo #F6F4EF, tinta #16213A, Inter + Space Grotesk (auto-hospedadas via @fontsource), cores dos caminhos com contraste AA para texto branco.

## 6. Pendências do grupo
- Adicionar os prints do Solver em `public/solver-parametros.png` e `public/solver-resultado.png` e trocar os placeholders na página Excel e Solver.
