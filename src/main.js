import 'katex/dist/katex.min.css';
import katex from 'katex';
import './style.css';
import { PATHS, PEOPLE, OBJECTIVES, BASE, SCENARIOS, LINKS } from './data.js';
import { solve, withParams, alternativeOptimum, bestIndividual, slacks, capacitySensitivity, round1 } from './model.js';

// ---------------- estado ----------------
const store = (() => { try { return window.localStorage; } catch { return null; } })();
let custom = null; // parâmetros editados (cenário "Personalizado")
try { custom = JSON.parse(store?.getItem('cc-custom') || 'null'); } catch { custom = null; }
let scenarioId = 'S0';
const fmt = (v, d = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const int = (v) => v.toLocaleString('pt-BR');
const pct = (v) => (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%';
const tex = (s, display = true) => katex.renderToString(s, { displayMode: display, throwOnError: false });
const T = (s) => tex(s, false);

function currentParams() {
  if (scenarioId === 'CUSTOM' && custom) return withParams(custom);
  return withParams(SCENARIOS.find((s) => s.id === scenarioId)?.params || {});
}
let cache = {};
function current() {
  const key = scenarioId + JSON.stringify(custom || {});
  if (!cache[key]) {
    const res = solve(currentParams());
    cache[key] = { res, alt: alternativeOptimum(res) };
  }
  return cache[key];
}

// ---------------- navegação ----------------
const ROUTES = [
  { sec: 'O problema' },
  { path: '/', label: 'Visão geral', n: 1, render: pageOverview },
  { path: '/participantes', label: 'Participantes', n: 2, render: pagePeople },
  { path: '/parametros', label: 'Parâmetros', n: 3, render: pageParams },
  { sec: 'O modelo' },
  { path: '/modelo', label: 'Modelo matemático', n: 4, render: pageModel },
  { path: '/compatibilidade', label: 'Compatibilidade', n: 5, render: pageCompat },
  { path: '/excel-solver', label: 'Excel e Solver', n: 6, render: pageSolver },
  { sec: 'Resultados' },
  { path: '/otimizacao', label: 'Otimização e análise', n: 7, render: pageOpt },
  { path: '/cenarios', label: 'Cenários e sensibilidade', n: 8, render: pageScen },
  { path: '/portfolio', label: 'Portfólio', n: 9, render: pagePortfolio },
];

function shell() {
  document.getElementById('app').innerHTML = `
  <div class="layout">
    <aside class="side" id="side">
      <div class="brand"><div class="brand-mark"><span></span></div><div><b>Career Circles</b><small>PO Aplicada • UFABC • Grupo 1</small></div></div>
      <nav class="nav" id="nav">${ROUTES.map((r) => r.sec ? `<div class="nav-sec">${r.sec}</div>` : `<a href="#${r.path}" data-p="${r.path}"><span class="num">${r.n}</span>${r.label}</a>`).join('')}</nav>
      <div class="side-foot">Dados simulados para fins didáticos. Modelo idêntico ao do Excel Solver.</div>
    </aside>
    <main class="main">
      <div class="topbar">
        <div style="display:flex;gap:10px;align-items:center"><button class="btn ghost menu-btn" id="menu">☰</button><span class="crumb" id="crumb"></span></div>
        <label class="scen">Cenário ativo
          <select id="scen">${SCENARIOS.map((s) => `<option value="${s.id}">${s.id} · ${s.name}</option>`).join('')}<option value="CUSTOM">Personalizado (Parâmetros)</option></select>
        </label>
      </div>
      <div id="page"></div>
      <div class="foot">Career Circles Optimizer • Pesquisa Operacional Aplicada (UFABC), Grupo 1 • Programação Linear Inteira Binária resolvida de forma exata • Dados simulados; não representam alocações reais.</div>
    </main>
  </div>`;
  document.getElementById('scen').addEventListener('change', (e) => { scenarioId = e.target.value; if (scenarioId === 'CUSTOM' && !custom) custom = { ...BASE }; render(); });
  document.getElementById('menu').addEventListener('click', () => document.getElementById('side').classList.toggle('open'));
}
function render() {
  const path = location.hash.replace(/^#/, '') || '/';
  const route = ROUTES.find((r) => r.path === path) || ROUTES[1];
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('on', a.dataset.p === route.path));
  document.getElementById('crumb').textContent = `${route.n} · ${route.label}`;
  document.getElementById('scen').value = scenarioId;
  document.getElementById('side').classList.remove('open');
  document.getElementById('page').innerHTML = route.render();
  route.after?.();
  if (route.path === '/parametros') bindParams();
  window.scrollTo(0, 0);
}

// ---------------- componentes ----------------
const kpi = (v, l, s = '', cls = '') => `<div class="card kpi"><div class="v ${cls}">${v}</div><div class="l">${l}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;
const dot = (j) => `<span class="path-dot" style="background:${PATHS[j].color}"></span>`;
const pathName = (j) => (j < 0 ? '<span class="muted">Sem alocação</span>' : `${dot(j)}${PATHS[j].name}`);
function usageBars(res) {
  return PATHS.map((p, j) => {
    const cap = res.par.cap[j], u = res.used[j], full = cap > 0 && u >= cap;
    return `<div style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;font-size:14px;margin-bottom:5px"><span>${dot(j)}${p.name}</span><span><b>${u}/${cap}</b> ${full ? '<span class="pill orange">Lotado</span>' : cap === 0 ? '<span class="pill">Fechado</span>' : '<span class="pill teal">Com folga</span>'}</span></div><div class="bar"><i style="width:${cap ? (u / cap) * 100 : 0}%;background:${p.color}"></i></div></div>`;
  }).join('');
}
function scenarioLabel() {
  if (scenarioId === 'CUSTOM') return 'Personalizado';
  const s = SCENARIOS.find((x) => x.id === scenarioId); return `${s.id} · ${s.name}`;
}

// ---------------- páginas ----------------
function pageOverview() {
  const { res } = current();
  const cap = res.par.cap.reduce((a, b) => a + b, 0);
  return `
  <section class="hero">
    <div class="tag">Pesquisa Operacional Aplicada • Programação Linear Inteira Binária</div>
    <h1>Quem vai para qual caminho de carreira?</h1>
    <p>16 participantes do Career Circles precisam de um próximo passo. Há 5 caminhos e só 15 vagas. Este modelo decide, de uma vez, a melhor distribuição para o grupo, respeitando interesses, pré-requisitos, disponibilidade e vagas.</p>
    <div class="people">${PEOPLE.map((p) => `<span class="${p.D ? '' : 'off'}" title="${p.id}"></span>`).join('')}</div>
  </section>

  <div class="grid g4">
    ${kpi(`${res.allocated}/${PEOPLE.length}`, 'participantes com indicação', `cobertura de ${pct(res.coverage)}`, 'ok')}
    ${kpi(int(res.unassigned), 'sem indicação', res.unassigned ? PEOPLE.filter((_, i) => res.alloc[i] < 0).map((p) => p.id).join(', ') : '—')}
    ${kpi(fmt(res.cost), 'custo de incompatibilidade', `média de ${fmt(res.allocated ? res.cost / res.allocated : 0)} por pessoa`)}
    ${kpi(fmt(res.Z), 'função objetivo Z (mínimo)', `= ${fmt(res.cost)} + ${int(res.par.penalty)} × ${res.unassigned}`)}
  </div>

  <h2>O contexto</h2>
  <div class="grid g3">
    <div class="card"><h3>O que é o Career Circles</h3><p class="small">Programa interno de desenvolvimento de carreira de uma empresa multinacional de tecnologia. Rodas de 3 a 7 colegas, de vários países, conversam sobre objetivos profissionais. São 4 ciclos por ano.</p></div>
    <div class="card"><h3>O momento da decisão</h3><p class="small">No fim de cada ciclo, cada participante precisa de um <b>próximo passo concreto</b>. Estudamos um ciclo (o Ciclo 1), com 16 participantes em 4 grupos.</p></div>
    <div class="card"><h3>O problema hoje</h3><p class="small">A indicação é feita caso a caso. Resultado: indicações que não combinam, caminhos disputados que lotam e pessoas que terminam o ciclo sem encaminhamento.</p></div>
  </div>

  <h2>Os 5 caminhos e as vagas (${scenarioLabel()})</h2>
  <div class="doors">${PATHS.map((p, j) => `<div class="door" style="background:${p.color}"><b>${p.name}</b><div class="cap">${res.par.cap[j]}</div><small>vagas • ${res.used[j]} ocupadas</small><small style="margin-top:8px">${p.desc}</small></div>`).join('')}</div>
  <p class="small muted" style="margin-top:8px">${cap} vagas para ${PEOPLE.length} pessoas: mesmo que todos fossem elegíveis, no máximo ${Math.min(cap, PEOPLE.length)} seriam atendidos.</p>

  <h2>Objetivo do modelo</h2>
  <div class="grid g2">
    <div class="note teal"><b class="t">1º — Cobertura</b>Ninguém fica de fora se houver uma vaga possível para ele.</div>
    <div class="note gold"><b class="t">2º — Encaixe</b>Entre as soluções de cobertura máxima, a de menor incompatibilidade total.</div>
  </div>

  <h2>Como navegar</h2>
  <div class="grid g3">
    <a class="card" href="#/modelo"><h3>Modelo matemático →</h3><p class="small muted">Variáveis, função objetivo, restrições e limites laterais, com o significado de cada um.</p></a>
    <a class="card" href="#/excel-solver"><h3>Excel e Solver →</h3><p class="small muted">Onde está a planilha e como o Solver é configurado e executado.</p></a>
    <a class="card" href="#/otimizacao"><h3>Resultado e análise crítica →</h3><p class="small muted">A decisão final, o que cada restrição mostra e como aplicar na prática.</p></a>
  </div>`;
}

function pagePeople() {
  return `
  <h1>Participantes</h1>
  <p class="lead">16 perfis simulados (Ciclo 1), inspirados em uma base de Mentoring maquiada. Interesse de 0 a 5 e pré-requisito 0/1 para cada caminho.</p>
  <div class="tablewrap"><table>
    <thead><tr><th>ID</th><th>Grupo</th><th>Região</th><th>Objetivo prioritário</th><th class="c">Disp.</th>${PATHS.map((p) => `<th class="c">${p.short}<br><span style="font-weight:500">I / R</span></th>`).join('')}</tr></thead>
    <tbody>${PEOPLE.map((p) => `<tr class="${p.D ? '' : 'hl'}"><td><b>${p.id}</b></td><td>${p.group}</td><td class="small">${p.region}</td><td class="small">${OBJECTIVES[p.obj].pt}<br><span class="muted">${OBJECTIVES[p.obj].en}</span></td><td class="c">${p.D ? '<span class="pill teal">Sim</span>' : '<span class="pill orange">Não</span>'}</td>${p.I.map((v, j) => `<td class="c">${v} / ${p.R[j]}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>
  <p class="small muted" style="margin-top:10px">O CC012 está indisponível no ciclo (D = 0): todas as combinações dele ficam bloqueadas pela elegibilidade.</p>`;
}

function pageParams() {
  const p = scenarioId === 'CUSTOM' && custom ? withParams(custom) : currentParams();
  return `
  <h1>Parâmetros</h1>
  <p class="lead">Valores do cenário ativo (<b>${scenarioLabel()}</b>). Para testar outros valores, edite abaixo: o site passa para o cenário "Personalizado" e o otimizador recalcula na hora.</p>
  <div class="grid g2">
    <div class="card"><h3>Pesos da nota de encaixe</h3>
      ${['Interesse do participante', 'Alinhamento com o objetivo', 'Pré-requisito / prontidão'].map((l, k) => `<div class="chk" style="justify-content:space-between;margin:8px 0"><span>${l}</span><input type="number" step="0.05" min="0" max="1" data-w="${k}" value="${p.weights[k]}"></div>`).join('')}
      <div class="small muted" id="wsum">Soma: ${fmt(p.weights.reduce((a, b) => a + b, 0), 2)} (deve ser 1,00)</div>
    </div>
    <div class="card"><h3>Regras</h3>
      <div class="chk" style="justify-content:space-between;margin:8px 0"><span>Interesse mínimo (0–5)</span><input type="number" min="0" max="5" step="1" data-k="imin" value="${p.imin}"></div>
      <div class="chk" style="justify-content:space-between;margin:8px 0"><span>Penalidade P por pessoa sem vaga</span><input type="number" min="0" step="50" data-k="penalty" value="${p.penalty}"></div>
      <div class="chk" style="justify-content:space-between;margin:8px 0"><span>Ciclo da simulação (1–4)</span><input type="number" min="1" max="4" step="1" data-k="cycle" value="${p.cycle}"></div>
      <p class="small muted">P = 100 × (n + 1) = 1.700, com n = 16. Como 16 × 100 = 1.600 &lt; 1.700, deixar alguém sem vaga sempre custa mais do que qualquer encaixe ruim. O Project Marketplace só abre no Ciclo 1.</p>
    </div>
  </div>
  <h2>Vagas por caminho (V<sub>j</sub>)</h2>
  <div class="grid g5">${PATHS.map((x, j) => `<div class="card"><div>${dot(j)}<b>${x.name}</b></div><input style="margin-top:10px" type="number" min="0" step="1" data-cap="${j}" value="${p.cap[j]}"><div class="small muted" style="margin-top:6px">${j === 4 ? 'aberto só no Ciclo 1' : 'todos os ciclos'}</div></div>`).join('')}</div>
  <div style="display:flex;gap:10px;margin-top:16px"><button class="btn" id="restore">Restaurar dados originais</button><a class="btn ghost" href="#/otimizacao">Ver resultado →</a></div>

  <h2>Mapa de objetivos (alinhamento A<sub>ij</sub>, 0 a 100)</h2>
  <div class="tablewrap"><table><thead><tr><th>Objetivo prioritário</th>${PATHS.map((x) => `<th class="n">${x.short}</th>`).join('')}</tr></thead>
  <tbody>${OBJECTIVES.map((o) => `<tr><td><b>${o.pt}</b><br><span class="small muted">${o.en}</span></td>${o.A.map((a) => `<td class="n">${a}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="small muted" style="margin-top:8px">Fonte: aba 03_MAPA_OBJETIVOS da planilha. Os pesos e a régua são hipóteses didáticas, não calibração oficial da empresa.</p>`;
}
function bindParams() {
  const commit = () => {
    const base = scenarioId === 'CUSTOM' && custom ? withParams(custom) : currentParams();
    const next = { ...base, weights: [...base.weights], cap: [...base.cap] };
    document.querySelectorAll('[data-w]').forEach((el) => { next.weights[+el.dataset.w] = +el.value; });
    document.querySelectorAll('[data-cap]').forEach((el) => { next.cap[+el.dataset.cap] = Math.max(0, Math.round(+el.value)); });
    document.querySelectorAll('[data-k]').forEach((el) => { next[el.dataset.k] = +el.value; });
    custom = next; scenarioId = 'CUSTOM'; cache = {};
    try { store?.setItem('cc-custom', JSON.stringify(custom)); } catch {}
    document.getElementById('scen').value = 'CUSTOM';
    document.getElementById('wsum').textContent = `Soma: ${fmt(next.weights.reduce((a, b) => a + b, 0), 2)} (deve ser 1,00)`;
  };
  document.querySelectorAll('[data-w],[data-cap],[data-k]').forEach((el) => el.addEventListener('change', commit));
  document.getElementById('restore').addEventListener('click', () => { custom = null; scenarioId = 'S0'; cache = {}; try { store?.removeItem('cc-custom'); } catch {} render(); });
}

function pageModel() {
  return `
  <h1>Modelo matemático</h1>
  <p class="lead">Programação Linear Inteira Binária (PLIB) de alocação capacitada. É a mesma formulação implementada no Excel Solver. Cada elemento aparece com a fórmula e com o que significa.</p>

  <div class="step"><div class="k">1</div><div><h3>Conjuntos e índices</h3>
    <div class="formula">${tex('i \\in I = \\{1,\\dots,16\\}\\ \\text{(participantes)} \\qquad j \\in J = \\{1,\\dots,5\\}\\ \\text{(caminhos)}')}</div>
    <p class="small">j = 1 Mentee, 2 Mentor, 3 Líder CC, 4 Training Path, 5 Project Marketplace.</p></div></div>

  <div class="step"><div class="k">2</div><div><h3>Parâmetros (dados de entrada)</h3>
  <div class="tablewrap"><table><thead><tr><th>Símbolo</th><th>Significado</th><th>Valor</th><th>Aba do Excel</th></tr></thead><tbody>
    <tr><td>${T('I_{ij}')}</td><td>Interesse da pessoa i no caminho j</td><td>0 a 5</td><td>02_PERFIS_CC</td></tr>
    <tr><td>${T('A_{ij}')}</td><td>Alinhamento entre o objetivo de i e o caminho j</td><td>0 a 100</td><td>03_MAPA_OBJETIVOS</td></tr>
    <tr><td>${T('R_{ij}')}</td><td>i cumpre o pré-requisito de j?</td><td>0 ou 1</td><td>02_PERFIS_CC</td></tr>
    <tr><td>${T('D_i,\\ O_j')}</td><td>Disponibilidade da pessoa; caminho aberto no ciclo</td><td>0 ou 1</td><td>02_PERFIS_CC / 04_COMPATIBILIDADE</td></tr>
    <tr><td>${T('w_I, w_A, w_R')}</td><td>Pesos da nota</td><td>0,50 / 0,35 / 0,15</td><td>01_PARAMETROS</td></tr>
    <tr><td>${T('I_{\\min}')}</td><td>Interesse mínimo para ser elegível</td><td>1</td><td>01_PARAMETROS</td></tr>
    <tr><td>${T('V_j')}</td><td>Vagas do caminho j</td><td>4, 2, 2, 5, 2</td><td>01_PARAMETROS</td></tr>
    <tr><td>${T('P')}</td><td>Penalidade por pessoa sem indicação</td><td>1.700</td><td>01_PARAMETROS</td></tr>
  </tbody></table></div></div></div>

  <div class="step"><div class="k">3</div><div><h3>Nota de encaixe (score) e custo de incompatibilidade</h3>
    <div class="formula">${tex('S_{ij} = 0{,}50\\,(20\\,I_{ij}) + 0{,}35\\,A_{ij} + 0{,}15\\,(100\\,R_{ij}) \\qquad C_{ij} = 100 - S_{ij}')}</div>
    <p>O interesse (0–5) vai × 20 e o requisito (0/1) vai × 100, para os três termos ficarem na escala 0–100. O score é arredondado a 1 casa como o ROUND do Excel.</p>
    <div class="note teal"><b class="t">Exemplo: CC002 como Mentor</b>Interesse 4, alinhamento 75, requisito 1 ⇒ ${T('S = 0{,}50\\cdot 80 + 0{,}35\\cdot 75 + 0{,}15\\cdot 100 = 81{,}3')} ⇒ ${T('C = 18{,}7')}. Quanto menor o custo, melhor o encaixe.</div></div></div>

  <div class="step"><div class="k">4</div><div><h3>Elegibilidade</h3>
    <div class="formula">${tex('E_{ij} = \\begin{cases}1 & \\text{se } I_{ij} \\ge 1,\\ R_{ij}=1,\\ D_i=1 \\text{ e } O_j = 1\\\\ 0 & \\text{caso contrário}\\end{cases}')}</div>
    <p>Dos 80 pares, <b>51 são elegíveis</b> e 29 ficam bloqueados. O CC012 tem os 5 bloqueados porque não está disponível. O filtro só elimina quem tem interesse zero; o quanto a pessoa quer já entra na nota, com peso de 50%.</p></div></div>

  <div class="step"><div class="k">5</div><div><h3>Variável de decisão (binária)</h3>
    <div class="formula">${tex('x_{ij} = \\begin{cases}1 & \\text{se a pessoa } i \\text{ for indicada ao caminho } j\\\\ 0 & \\text{caso contrário}\\end{cases} \\qquad u_i = 1 - \\textstyle\\sum_j x_{ij}')}</div>
    <p><b>80 variáveis</b> (16 × 5), nas células B46:F61 do Excel. A auxiliar ${T('u_i')} vale 1 quando a pessoa fica sem indicação (o "destino fictício").</p>
    <div class="note gold"><b class="t">Por que é Programação Linear INTEIRA?</b>A "carga" é uma pessoa, e pessoa é indivisível: não existe "meia pessoa em Mentor". Por isso ${T('x_{ij} \\in \\{0,1\\}')}. No Solver, isso é a restrição <b>bin</b>. É a lógica do problema de transporte da aula: origem = participante (oferta 1), destino = caminho (capacidade ${T('V_j')}), custo da rota = ${T('C_{ij}')}.</div></div></div>

  <div class="step"><div class="k">6</div><div><h3>Função objetivo</h3>
    <div class="formula">${tex('\\min Z = \\underbrace{\\sum_i \\sum_j C_{ij}\\, x_{ij}}_{\\text{incompatibilidade}} + \\underbrace{P \\sum_i \\Big(1 - \\sum_j x_{ij}\\Big)}_{\\text{multa por quem fica sem vaga}}')}</div>
    <p>Sem a multa, "não indicar ninguém" teria custo zero e seria o ótimo. Com ${T('P = 1.700 > 16 \\times 100')}, deixar alguém de fora nunca compensa: o modelo primeiro maximiza a cobertura e depois minimiza a incompatibilidade. Excel: B70 (Mín.).</p>
    <div class="formula">${tex('\\max W = \\sum_i \\sum_j (P - C_{ij})\\, x_{ij} \\qquad W = 16P - Z')}</div>
    <p class="small muted">Forma equivalente de maximização (Excel: E67, Máx.): mesma solução ótima, porque W e Z diferem por uma constante.</p></div></div>

  <div class="step"><div class="k">7</div><div><h3>Restrições e o que significam</h3>
  <div class="tablewrap"><table><thead><tr><th></th><th>Restrição</th><th class="c">Qtd.</th><th>Significado</th><th>Solver</th></tr></thead><tbody>
    <tr><td><b>R1</b></td><td>${T('\\sum_j x_{ij} \\le 1\\ \\ \\forall i')}</td><td class="c">16</td><td>No máximo uma indicação por pessoa. É ≤ e não =, porque há mais pessoas que vagas; com "=" o problema seria inviável.</td><td class="small">G46:G61 ≤ 1</td></tr>
    <tr><td><b>R2</b></td><td>${T('\\sum_i x_{ij} \\le V_j\\ \\ \\forall j')}</td><td class="c">5</td><td>Nenhum caminho passa das suas vagas.</td><td class="small">B62:F62 ≤ B63:F63</td></tr>
    <tr><td><b>R3</b></td><td>${T('x_{ij} \\le E_{ij}\\ \\ \\forall i,j')}</td><td class="c">80</td><td>Só indica pares elegíveis; se ${T('E_{ij}=0')}, força ${T('x_{ij}=0')}.</td><td class="small">B46:F61 ≤ B26:F41</td></tr>
    <tr><td><b>R4</b></td><td>${T('x_{ij} \\in \\{0,1\\}')}</td><td class="c">80</td><td>Decisão binária: pessoa indivisível.</td><td class="small">B46:F61 = bin</td></tr>
  </tbody></table></div></div></div>

  <div class="step"><div class="k">8</div><div><h3>Limites laterais</h3>
    <div class="formula">${tex('0 \\le x_{ij} \\le 1 \\ \\text{ e } \\ x_{ij} \\in \\mathbb{Z} \\ \\Rightarrow\\ x_{ij} \\in \\{0,1\\}')}</div>
    <div class="grid g3"><div class="note"><b class="t">Inferior = 0</b>Não negatividade: não existe indicação negativa ("Tornar variáveis irrestritas não negativas" no Solver).</div><div class="note"><b class="t">Superior = 1</b>Ninguém é indicado duas vezes ao mesmo caminho.</div><div class="note"><b class="t">Teto efetivo = E<sub>ij</sub></b>Nos 29 pares bloqueados, o limite superior cai para 0.</div></div></div></div>

  <div class="step"><div class="k">9</div><div><h3>Tamanho e método</h3>
    <p>80 variáveis binárias e 101 restrições funcionais (16 + 5 + 80). No Excel: LP Simplex com Branch & Bound por causa do "bin". Neste site, o mesmo modelo é resolvido de forma exata como <b>fluxo de custo mínimo</b> (a matriz é totalmente unimodular, então o ótimo é inteiro), com custos em décimos inteiros. Os resultados batem com o Solver e com uma validação independente em Python (PuLP/HiGHS).</p></div></div>`;
}

function pageCompat() {
  const { res } = current();
  return `
  <h1>Compatibilidade</h1>
  <p class="lead">Custo de incompatibilidade ${T('C_{ij}')} para cada par (cenário ${scenarioLabel()}). Cinza = bloqueado pela elegibilidade. Contorno laranja = ${T('x_{ij}=1')} na solução ótima.</p>
  <div class="tablewrap"><table><thead><tr><th>Participante</th>${PATHS.map((p) => `<th class="c">${p.short}</th>`).join('')}<th class="c">Elegíveis</th></tr></thead><tbody>
  ${res.M.map((row, i) => `<tr><td><b>${PEOPLE[i].id}</b></td>${row.map((c, j) => {
    if (!c.E) return '<td><div class="cell blocked">×</div></td>';
    const t = Math.min(1, c.C / 45); const bg = `rgba(42,157,143,${(0.85 - t * 0.75).toFixed(2)})`;
    return `<td><div class="cell ${res.alloc[i] === j ? 'sel' : ''}" style="background:${bg};color:${t < .45 ? '#fff' : '#1b2430'}" title="S = ${fmt(c.S)}">${fmt(c.C)}</div></td>`;
  }).join('')}<td class="c">${row.filter((c) => c.E).length}</td></tr>`).join('')}
  </tbody></table></div>
  <p class="small muted" style="margin-top:8px">Passe o mouse sobre uma célula para ver o score S. ${res.M.flat().filter((c) => c.E).length} pares elegíveis.</p>`;
}

function pageSolver() {
  const rows = [['Definir objetivo', '$B$70 → Mín. (ou $E$67 → Máx.)', 'Z = B67 + B69 × P'], ['Alterando células variáveis', '$B$46:$F$61', 'As 80 variáveis xᵢⱼ'], ['Restrição 1', '$G$46:$G$61 <= 1', 'R1: uma indicação por pessoa'], ['Restrição 2', '$B$62:$F$62 <= $B$63:$F$63', 'R2: capacidade'], ['Restrição 3', '$B$46:$F$61 <= $B$26:$F$41', 'R3: elegibilidade'], ['Restrição 4', '$B$46:$F$61 = bin', 'R4: binária (inteira 0/1)'], ['Opção', 'Tornar variáveis irrestritas não negativas', 'Limite lateral inferior 0'], ['Método', 'LP Simplex', 'Branch & Bound por causa do bin']];
  const abas = [['01_PARAMETROS', 'Pesos, interesse mínimo, ciclo, P e vagas (editáveis)'], ['02_PERFIS_CC', '16 participantes: objetivo, disponibilidade, interesses e requisitos'], ['03_MAPA_OBJETIVOS', 'Régua de alinhamento Aᵢⱼ'], ['04_COMPATIBILIDADE', '80 pares: Eᵢⱼ, Sᵢⱼ e Cᵢⱼ por fórmula'], ['05_SOLVER', 'Matrizes de custo, elegibilidade e decisão; Z (B70) e W (E67)'], ['06_CENARIOS / 09_RESULTADOS_OTIMOS / 10_ALOCACOES', 'Registro dos seis cenários'], ['11_ROTEIRO_SOLVER', 'Roteiro para demonstrar o Solver ao vivo']];
  return `
  <h1>Excel e Solver</h1>
  <p class="lead">O modelo foi implementado e executado no Microsoft Excel com o suplemento Solver.</p>
  <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap"><div><b>Planilha do modelo</b><div class="small muted">Career_Circles_Modelo_Principal_Revisado_v2.xlsx</div></div><a class="btn" href="${LINKS.planilha}" target="_blank" rel="noopener">Abrir no Google Drive ↗</a></div>
  <h2>Configuração do Solver</h2>
  <div class="tablewrap"><table><thead><tr><th>Campo</th><th>Preencher com</th><th>Corresponde a</th></tr></thead><tbody>${rows.map((r) => `<tr><td><b>${r[0]}</b></td><td><code>${r[1]}</code></td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div>
  <h2>Passo a passo</h2>
  <div class="grid g5">${[['Preparar', 'Na aba 05_SOLVER, apagar só os valores de B46:F61 (não as fórmulas).'], ['Abrir', 'Dados › Solver e preencher como na tabela.'], ['Resolver', 'Clicar em Resolver e em "Manter solução do Solver".'], ['Conferir', 'B68 = 15 • B69 = 1 • B67 = 217 • B70 = 1.917.'], ['Cenários', 'Mudar um parâmetro em 01_PARAMETROS e rodar de novo.']].map((s, k) => `<div class="card"><span class="pill">${k + 1}</span><h3 style="margin-top:8px">${s[0]}</h3><p class="small muted">${s[1]}</p></div>`).join('')}</div>
  <h2>Mapa das abas</h2>
  <div class="tablewrap"><table><tbody>${abas.map((a) => `<tr><td><b>${a[0]}</b></td><td>${a[1]}</td></tr>`).join('')}</tbody></table></div>
  <h2>Evidência de execução</h2>
  <div class="grid g2"><div class="ph">Print da janela "Parâmetros do Solver"<br><span class="small">(adicionar em public/solver-parametros.png)</span></div><div class="ph">Print da mensagem "O Solver encontrou uma solução"<br><span class="small">(adicionar em public/solver-resultado.png)</span></div></div>`;
}

function pageOpt() {
  const { res, alt } = current();
  const best = bestIndividual(res.M);
  const sl = slacks(res);
  const allocatedIdx = res.alloc.map((a, i) => i).filter((i) => res.alloc[i] >= 0);
  const firstChoice = allocatedIdx.filter((i) => Math.abs(res.M[i][res.alloc[i]].C - res.M[i][best[i]].C) < 1e-9).length;
  const second = allocatedIdx.filter((i) => Math.abs(res.M[i][res.alloc[i]].C - res.M[i][best[i]].C) >= 1e-9);
  const loss = second.length ? second.reduce((s, i) => s + res.M[i][res.alloc[i]].C - res.M[i][best[i]].C, 0) / second.length : 0;
  const byPath = PATHS.map((p, j) => ({ j, ids: PEOPLE.filter((_, i) => res.alloc[i] === j).map((x) => x.id) }));
  const out = PEOPLE.filter((_, i) => res.alloc[i] < 0);
  return `
  <h1>Otimização e análise crítica</h1>
  <p class="lead">Solução ótima exata do cenário <b>${scenarioLabel()}</b>.</p>
  <div class="grid g4">
    ${kpi(`${res.allocated}/${PEOPLE.length}`, 'participantes alocados', `cobertura de ${pct(res.coverage)}`, 'ok')}
    ${kpi(fmt(res.cost), 'custo de incompatibilidade', `média ${fmt(res.allocated ? res.cost / res.allocated : 0)} • nota média ${fmt(res.allocated ? 100 - res.cost / res.allocated : 0)}`)}
    ${kpi(fmt(res.Z), 'Z mínimo', `= ${fmt(res.cost)} + ${int(res.par.penalty)} × ${res.unassigned}`)}
    ${kpi(fmt(res.W), 'W máximo equivalente', '= 16P − Z')}
  </div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card"><h3>Uso das vagas</h3>${usageBars(res)}</div>
    <div class="card"><h3>Decisão por caminho (x<sub>ij</sub> = 1)</h3>${byPath.map((b) => `<div style="margin:8px 0">${dot(b.j)}<b>${PATHS[b.j].name}</b> <span class="muted">(${b.ids.length}/${res.par.cap[b.j]})</span><div class="small">${b.ids.join(', ') || '—'}</div></div>`).join('')}${out.length ? `<div style="margin-top:10px" class="small"><b>Sem alocação:</b> ${out.map((p) => p.id + (p.D ? '' : ' (indisponível)')).join(', ')}</div>` : ''}</div>
  </div>

  <h2>Alocação por participante</h2>
  <div class="tablewrap"><table><thead><tr><th>Participante</th><th>Objetivo</th><th>Caminho indicado</th><th class="n">Score S</th><th class="n">Custo C</th><th>Melhor opção individual?</th></tr></thead><tbody>
  ${PEOPLE.map((p, i) => { const j = res.alloc[i]; const b = best[i]; const isBest = j >= 0 && Math.abs(res.M[i][j].C - res.M[i][b].C) < 1e-9;
    return `<tr class="${j >= 0 && !isBest ? 'hl' : ''}"><td><b>${p.id}</b></td><td class="small">${OBJECTIVES[p.obj].pt}</td><td>${pathName(j)}</td><td class="n">${j >= 0 ? fmt(res.M[i][j].S) : '—'}</td><td class="n">${j >= 0 ? fmt(res.M[i][j].C) : '—'}</td><td>${j < 0 ? (b < 0 ? '<span class="pill">sem opção elegível</span>' : '<span class="pill orange">sem vaga</span>') : isBest ? '<span class="pill teal">Sim</span>' : `<span class="pill gold">Não (${PATHS[b].short}: ${fmt(res.M[i][b].C)})</span>`}</td></tr>`; }).join('')}
  </tbody></table></div>

  <h2>Análise crítica do resultado</h2>
  <div class="grid g2">
    <div class="note teal"><b class="t">O que o ótimo significa</b>${res.allocated} de ${PEOPLE.length} pessoas recebem um caminho, com o menor desencaixe possível (${fmt(res.cost)} pontos). ${firstChoice} recebem exatamente a melhor opção individual; ${second.length} ficam com outra opção (perda média de ${fmt(loss)} pontos). O modelo otimiza o <b>grupo</b>, não cada pessoa isoladamente.</div>
    <div class="note"><b class="t">Quem ficou de fora e por quê</b>${out.length ? out.map((p) => `${p.id}: ${p.D ? 'não havia vaga elegível suficiente' : 'indisponível no ciclo (não faltou vaga)'}`).join('; ') + '.' : 'Ninguém.'} ${scenarioId === 'S0' ? 'Deve ser reavaliado no próximo ciclo.' : ''}</div>
    ${scenarioId === 'S0' ? `<div class="note gold"><b class="t">Exemplo: dança das cadeiras</b>Líder CC tinha 3 interessados como 1ª opção para 2 vagas. Tirar CC009 custaria +14,2 e tirar CC015, +18,2; mover CC011 para Training Path custa só +9,8. Quem perde menos cede a vaga.</div>` : ''}
    <div class="note ${alt ? 'orange' : ''}"><b class="t">Ótimos alternativos</b>${alt ? `Existe outra solução com o mesmo Z = ${fmt(res.Z)}: ${alt.diff.map((i) => `${PEOPLE[i].id} em ${PATHS[alt.res.alloc[i]].name}`).join(' e ')}. O modelo é indiferente; o coordenador pode desempatar por critérios fora do modelo.` : 'Não encontramos outra solução com o mesmo Z.'}</div>
  </div>

  <h2>Interpretação de cada restrição no ótimo</h2>
  <p class="small muted">Restrição <b>ativa</b> = o resultado encosta no limite (folga zero): é ela que segura a solução.</p>
  <div class="tablewrap"><table><thead><tr><th>Restrição</th><th>Situação no ótimo</th><th>Leitura gerencial</th></tr></thead><tbody>
    <tr><td><b>R1</b> ${T('\\sum_j x_{ij}\\le 1')}</td><td>Ativa para ${sl.r1.filter((v) => v === 0).length} pessoas; folga 1 para ${sl.r1.filter((v) => v === 1).length} (${out.map((p) => p.id).join(', ') || '—'})</td><td>Ninguém é "dobrado" em dois programas. Com "= 1" o problema seria inviável.</td></tr>
    <tr><td><b>R2</b> ${T('\\sum_i x_{ij}\\le V_j')}</td><td>${sl.r2.map((s, j) => `${PATHS[j].short}: folga ${s}`).join(' • ')}</td><td>${sl.r2.every((s) => s === 0) ? 'Todas ativas: a capacidade é o <b>gargalo</b> e o motivo das segundas opções.' : 'Onde há folga, a vaga sobrou por falta de candidatos elegíveis melhores.'}</td></tr>
    <tr><td><b>R3</b> ${T('x_{ij}\\le E_{ij}')}</td><td>${res.allocated} pares escolhidos, todos elegíveis; ${sl.blocked} bloqueados ficam em 0</td><td>Nenhuma indicação viola interesse, requisito, disponibilidade ou janela.</td></tr>
    <tr><td><b>R4</b> ${T('x_{ij}\\in\\{0,1\\}')}</td><td>As 80 variáveis terminam em 0 ou 1</td><td>Decisão executável: indicar ou não. A relaxação linear também dá 0/1 aqui (unimodularidade), mas o "bin" segue necessário se entrarem restrições extras.</td></tr>
  </tbody></table></div>

  <h2>Como aplicar na prática</h2>
  <div class="grid g3">
    <div class="card"><h3>No ciclo</h3><p class="small">Rodar o modelo no início de cada ciclo. A indicação é sugestão: o colaborador aceita ou recusa. Se recusar, travar o par e reotimizar.</p></div>
    <div class="card"><h3>No planejamento</h3><p class="small">Se der para abrir uma vaga extra, priorizar Líder CC (maior ganho). Não ampliar o Training Path sem demanda. Garantir a janela do Marketplace.</p></div>
    <div class="card"><h3>Limitações</h3><p class="small">Dados simulados; pesos e vagas são hipóteses; recomendação ≠ aceite; disponibilidade é geral, não por caminho; idioma e fuso ainda não são restrições.</p></div>
  </div>`;
}

function pageScen() {
  const rows = SCENARIOS.map((s) => ({ s, r: solve(withParams(s.params)) }));
  const maxZ = Math.max(...rows.map((x) => x.r.allocated));
  const base = solve(withParams());
  const capS = capacitySensitivity(withParams(), base);
  const imin = [1, 2, 3, 4, 5].map((v) => ({ v, r: solve(withParams({ imin: v })) }));
  const pens = [0, 10, 20, 30, 40, 50, 100, 1700].map((v) => ({ v, r: solve(withParams({ penalty: v })) }));
  return `
  <h1>Cenários e sensibilidade</h1>
  <p class="lead">Cada cenário muda <b>um</b> parâmetro em relação ao S0 e roda o otimizador de novo, como no Solver.</p>
  <div class="tablewrap"><table><thead><tr><th>Cenário</th><th>Mudança</th><th class="n">Alocados</th><th>Cobertura</th><th class="n">Custo</th><th class="n">Custo médio</th><th class="n">Z</th><th></th></tr></thead><tbody>
  ${rows.map(({ s, r }) => `<tr><td><b>${s.id}</b> ${s.name}</td><td class="small">${s.change}</td><td class="n">${r.allocated}/16</td><td style="min-width:140px"><div class="bar"><i style="width:${(r.allocated / 16) * 100}%;background:${r.allocated >= 15 ? '#2a9d8f' : r.allocated >= 12 ? '#c9a227' : '#e76f51'}"></i></div></td><td class="n">${fmt(r.cost)}</td><td class="n">${fmt(r.cost / r.allocated)}</td><td class="n">${fmt(r.Z)}</td><td><button class="btn ghost" style="padding:5px 10px" onclick="window.__setScen('${s.id}')">Abrir</button></td></tr>`).join('')}
  </tbody></table></div>
  <div class="note orange" style="margin-top:12px"><b class="t">Atenção ao comparar</b>Custo total menor em S1 e S5 <b>não</b> significa cenário melhor: eles atendem menos gente. Compare primeiro a cobertura e depois o custo médio por pessoa atendida.</div>

  <h2>Leitura de cada cenário</h2>
  <div class="grid g3">
    <div class="card"><span class="pill orange">S1</span><p class="small" style="margin-top:8px">Cortar 3 vagas de mentoria tira 3 pessoas do programa. Mentee e Mentor são caminhos críticos.</p></div>
    <div class="card"><span class="pill">S2</span><p class="small" style="margin-top:8px">Abrir 4 vagas de Training não muda nada: investimento sem retorno neste ciclo.</p></div>
    <div class="card"><span class="pill orange">S3</span><p class="small" style="margin-top:8px">Sem a janela do Marketplace, 2 pessoas ficam de fora. O calendário importa.</p></div>
    <div class="card"><span class="pill teal">S4</span><p class="small" style="margin-top:8px">Mais peso ao interesse mantém a mesma alocação: a decisão é robusta aos pesos.</p></div>
    <div class="card"><span class="pill orange">S5</span><p class="small" style="margin-top:8px">Com 8 vagas, só metade é atendida. O modelo escolhe os melhores encaixes, mas a cobertura despenca.</p></div>
  </div>

  <h2>Quanto vale uma vaga a mais ou a menos (a partir do S0)</h2>
  <div class="tablewrap"><table><thead><tr><th>Caminho</th><th class="n">+1 vaga: Δ custo</th><th>+1 vaga: alocados</th><th>−1 vaga: alocados</th></tr></thead><tbody>
  ${capS.map((c) => `<tr class="${c.plus.dCost === Math.min(...capS.map((x) => x.plus.dCost)) ? 'hl' : ''}"><td>${dot(c.j)}${PATHS[c.j].name}</td><td class="n">${c.plus.dCost === 0 ? '0,0 (sem efeito)' : fmt(c.plus.dCost)}</td><td>${c.plus.allocated}/16</td><td>${c.minus.allocated}/16${c.minus.out.length ? ` (sai ${c.minus.out.map((i) => PEOPLE[i].id).join(', ')})` : ''}</td></tr>`).join('')}
  </tbody></table></div>
  <p class="small muted" style="margin-top:6px">A vaga extra mais valiosa é a de <b>Líder CC</b>. Cortar qualquer vaga deixa uma pessoa sem indicação: todas as restrições de capacidade estão ativas.</p>

  <div class="grid g2" style="margin-top:8px">
    <div><h2>Interesse mínimo</h2><div class="tablewrap"><table><thead><tr><th>I<sub>min</sub></th><th class="n">Alocados</th><th>Cobertura</th></tr></thead><tbody>${imin.map(({ v, r }) => `<tr class="${v === 1 ? 'hl' : ''}"><td>${v}${v === 1 ? ' <span class="pill teal">usado</span>' : ''}</td><td class="n">${r.allocated}/16</td><td style="min-width:120px"><div class="bar"><i style="width:${(r.allocated / 16) * 100}%;background:#1f3a5f"></i></div></td></tr>`).join('')}</tbody></table></div><p class="small muted" style="margin-top:6px">A regra mais sensível: com 5, só 7 de 16 seriam atendidos.</p></div>
    <div><h2>Penalidade P</h2><div class="tablewrap"><table><thead><tr><th>P</th><th class="n">Alocados</th><th>Cobertura</th></tr></thead><tbody>${pens.map(({ v, r }) => `<tr class="${v === 1700 ? 'hl' : ''}"><td>${int(v)}${v === 1700 ? ' <span class="pill teal">usado</span>' : ''}</td><td class="n">${r.allocated}/16</td><td style="min-width:120px"><div class="bar"><i style="width:${(r.allocated / 16) * 100}%;background:#2a9d8f"></i></div></td></tr>`).join('')}</tbody></table></div><p class="small muted" style="margin-top:6px">Com P ≥ 40 a cobertura já é máxima; P = 1.700 é seguro por construção.</p></div>
  </div>`;
}

function pagePortfolio() {
  const et = [['Etapa 1', 'Cenário e escolha do modelo', 'Career Circles, 16 participantes, 5 caminhos e 15 vagas; alocação capacitada como PLIB.', '#/'], ['Etapa 2', 'Modelagem matemática', 'Conjuntos, parâmetros, variável binária, função objetivo, restrições e limites laterais.', '#/modelo'], ['Etapa 3', 'Execução no Solver', 'Planilha, configuração do Solver e validação independente em Python.', '#/excel-solver'], ['Etapa 4', 'Resultados e sensibilidade', 'Decisão final, interpretação das restrições, seis cenários e análise de sensibilidade.', '#/otimizacao']];
  const docs = [['Relatório técnico', 'Etapas 1 a 4 completas', LINKS.relatorio], ['Apresentação', 'Slides da apresentação final', LINKS.apresentacao], ['Planilha (Excel/Solver)', 'Modelo implementado', LINKS.planilha], ['Vídeo de treino', 'Explicação animada do modelo', LINKS.video], ['Pasta do trabalho final', 'Google Drive', LINKS.pasta]];
  return `
  <h1>Portfólio do projeto</h1>
  <p class="lead">Evolução do trabalho pelas quatro etapas do Projeto Final de Pesquisa Operacional Aplicada.</p>
  <div class="grid g4">${et.map((e) => `<a class="card" href="${e[3]}"><span class="pill teal">${e[0]}</span><h3 style="margin-top:10px">${e[1]}</h3><p class="small muted">${e[2]}</p></a>`).join('')}</div>
  <h2>Materiais</h2>
  <div class="grid g3">${docs.map((d) => `<a class="card" href="${d[2]}" target="_blank" rel="noopener"><h3>${d[0]} ↗</h3><p class="small muted">${d[1]}</p></a>`).join('')}</div>
  <h2>Referência</h2>
  <p>Artigo de referência usado pelo grupo: <a href="${LINKS.referencia}" target="_blank" rel="noopener">doi.org/10.1016/j.ejor.2022.08.008</a>.</p>
  <h2>Premissas e limitações</h2>
  <ul class="small"><li>Interesses, requisitos, pesos e vagas são simulados; a base de Mentoring maquiada não comprova participação real.</li><li>Não há dados de aceite, inscrição ou resultado posterior: o modelo recomenda, mas não mede efetividade.</li><li>Disponibilidade é geral por pessoa; idioma e fuso horário ainda não são restrições.</li><li>Training Path é tratado de forma agregada.</li></ul>`;
}

window.__setScen = (id) => { scenarioId = id; location.hash = '#/otimizacao'; render(); };
shell();
window.addEventListener('hashchange', render);
render();
