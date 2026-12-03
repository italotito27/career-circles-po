import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/space-grotesk/700.css';
import 'katex/dist/katex.min.css';
import katex from 'katex';
import './style.css';
import { PATHS, PEOPLE, OBJECTIVES, BASE, SCENARIOS, LINKS } from './data.js';
import { personaSvg } from './avatars.js';
import { logoSvg } from './logo.js';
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

// ---------------- estado de interface ----------------
let theme = 'dark';
try { theme = store?.getItem('cc-theme') || 'dark'; } catch {}
document.documentElement.dataset.theme = theme;
const ICON_SUN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>';
const ICON_MOON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';
const ui = { tour: 0, me: 10, status: {}, simJ: 2, simD: 1, approved: false };

// ---------------- navegação ----------------
const ROUTES = [
  { path: '/', label: 'Início', n: '•', render: pageOverview },
  { path: '/como-funciona', label: 'Como funciona', n: '?', render: pageTour },
  { sec: 'Para o colaborador' },
  { path: '/meu-proximo-passo', label: 'Meu próximo passo', n: 'A', render: pageMe },
  { sec: 'Para a coordenação' },
  { path: '/painel', label: 'Painel do ciclo', n: 'B', render: pagePanel },
  { sec: 'Como o modelo decide' },
  { path: '/participantes', label: 'Participantes', n: 1, render: pagePeople },
  { path: '/parametros', label: 'Parâmetros', n: 2, render: pageParams },
  { path: '/modelo', label: 'Modelo matemático', n: 3, render: pageModel },
  { path: '/compatibilidade', label: 'Compatibilidade', n: 4, render: pageCompat },
  { path: '/excel-solver', label: 'Excel e Solver', n: 5, render: pageSolver },
  { path: '/otimizacao', label: 'Otimização e análise', n: 6, render: pageOpt },
  { path: '/cenarios', label: 'Cenários e sensibilidade', n: 7, render: pageScen },
  { path: '/portfolio', label: 'Portfólio', n: 8, render: pagePortfolio },
];

const ICON_MENU = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
const ICON_X = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const PRIMARY = [['/', 'Início'], ['/como-funciona', 'Como funciona'], ['/meu-proximo-passo', 'Colaborador'], ['/painel', 'Coordenação']];
function shell() {
  const tech = ROUTES.filter((r) => typeof r.n === 'number');
  document.getElementById('app').innerHTML = `
  <header class="appbar">
    <div class="appbar-in">
      <button class="icon-btn" id="menu" aria-label="Abrir menu" aria-expanded="false" aria-controls="side">${ICON_MENU}</button>
      <a class="brand" href="#/">${logoSvg(36)}<span><b>Career Circles</b><small>Otimizador · UFABC</small></span></a>
      <nav class="primary" aria-label="Principal">${PRIMARY.map(([p, l]) => `<a href="#${p}" data-p="${p}">${l}</a>`).join('')}</nav>
      <div class="top-r">
        <label class="scen"><span>Cenário</span>
          <select id="scen">${SCENARIOS.map((s) => `<option value="${s.id}">${s.id} · ${s.name}</option>`).join('')}<option value="CUSTOM">Personalizado</option></select>
        </label>
        <button class="icon-btn" id="theme" title="Alternar tema claro/escuro" aria-label="Alternar tema claro/escuro"></button>
      </div>
    </div>
  </header>
  <div class="backdrop" id="backdrop"></div>
  <aside class="drawer" id="side" aria-label="Menu">
    <div class="drawer-h"><b>Menu</b><button class="icon-btn" id="close" aria-label="Fechar menu">${ICON_X}</button></div>
    <label class="drawer-scen">Cenário ativo<select id="scen2">${SCENARIOS.map((s) => `<option value="${s.id}">${s.id} · ${s.name}</option>`).join('')}<option value="CUSTOM">Personalizado</option></select></label>
    <nav class="nav drawer-primary">${PRIMARY.map(([p, l]) => `<a href="#${p}" data-p="${p}">${l}</a>`).join('')}</nav>
    <div class="nav-sec">Como o modelo decide</div>
    <nav class="nav">${tech.map((r) => `<a href="#${r.path}" data-p="${r.path}"><span class="num">${r.n}</span>${r.label}</a>`).join('')}</nav>
    <div class="side-foot">Dados simulados para fins didáticos. Modelo idêntico ao do Excel Solver.</div>
  </aside>
  <main class="main">
    <div id="page"></div>
    <div class="foot">Career Circles Optimizer • Pesquisa Operacional Aplicada (UFABC), Grupo 1 • Programação Linear Inteira Binária resolvida de forma exata • Dados simulados; não representam alocações reais.</div>
  </main>`;
  document.getElementById('scen').addEventListener('change', (e) => { scenarioId = e.target.value; if (scenarioId === 'CUSTOM' && !custom) custom = { ...BASE }; render(); });
  document.getElementById('scen2').addEventListener('change', (e) => { document.getElementById('scen').value = e.target.value; document.getElementById('scen').dispatchEvent(new Event('change')); });
  document.getElementById('page').addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const act = el.dataset.act, v = el.dataset.v;
    if (act === 'status') ui.status[ui.me] = v || null;
    if (act === 'tour') ui.tour = +v;
    if (act === 'simj') ui.simJ = +v;
    if (act === 'simd') ui.simD = +v;
    if (act === 'approve') ui.approved = v === '1';
    if (act === 'me') { ui.me = +v; location.hash = '#/meu-proximo-passo'; return; }
    render();
  });
  document.getElementById('page').addEventListener('change', (e) => {
    if (e.target.id === 'me-sel') { ui.me = +e.target.value; render(); }
  });
  const tb = document.getElementById('theme');
  const paintTheme = () => { tb.innerHTML = theme === 'dark' ? ICON_SUN : ICON_MOON; };
  paintTheme();
  tb.addEventListener('click', () => { theme = theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = theme; try { store?.setItem('cc-theme', theme); } catch {} paintTheme(); });
  const side = document.getElementById('side'), bd = document.getElementById('backdrop'), mb = document.getElementById('menu');
  const setMenu = (open) => { side.classList.toggle('open', open); bd.classList.toggle('open', open); mb.setAttribute('aria-expanded', open); };
  mb.addEventListener('click', () => setMenu(!side.classList.contains('open')));
  document.getElementById('close').addEventListener('click', () => setMenu(false));
  bd.addEventListener('click', () => setMenu(false));
  window.__closeMenu = () => setMenu(false);
}
let lastPath = null;
function render() {
  const path = location.hash.replace(/^#/, '') || '/';
  const route = ROUTES.find((r) => r.path === path) || ROUTES[0];
  document.querySelectorAll('a[data-p]').forEach((a) => a.classList.toggle('on', a.dataset.p === route.path));
  document.getElementById('scen').value = scenarioId;
  document.getElementById('scen2').value = scenarioId;
  window.__closeMenu?.();
  document.getElementById('page').innerHTML = route.render();
  route.after?.();
  if (route.path === '/parametros') bindParams();
  if (route.path !== lastPath) window.scrollTo(0, 0);
  lastPath = route.path;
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
  const pick3 = [10, 1, 4];
  return `
  <section class="home">
    <div class="home-hero">
      <h1>Quem vai para qual caminho de carreira?</h1>
    </div>
    <div class="choices">
      <a class="choice c-colab" href="#/meu-proximo-passo">
        <div class="ill-colab"><span class="bub b1"></span><span class="bub b2"></span><div class="duo"><span class="big-av">${personaSvg(10, 132)}</span><div class="float-card"><small>Próximo passo</small><b>Training Path</b><span class="meter"><i style="width:76%"></i></span><em>76 de encaixe</em></div></div></div>
        <div class="txt"><b>Sou colaborador</b><span>Descubra seu próximo passo e por que ele combina com você.</span><em class="go">Entrar →</em></div></a>
      <a class="choice c-coord" href="#/painel">
        <div class="ill-coord"><span class="bub b1"></span><span class="bub b2"></span><div class="cols">${PATHS.map((p, j) => `<div class="mcol"><i style="background:${['#2A9D8F', '#3B82F6', '#E9B10A', '#F97316', '#EF4444'][j]}"></i>${PEOPLE.map((_, i) => i).filter((i) => res.alloc[i] === j).map((i) => `<span>${personaSvg(i, 26)}</span>`).join('')}</div>`).join('')}</div></div>
        <div class="txt"><b>Sou coordenador</b><span>Revise as indicações, resolva alertas e simule vagas.</span><em class="go">Entrar →</em></div></a>
    </div>
    <a class="model-band" href="#/como-funciona">
      <div class="lead-row"><div class="qm" aria-hidden="true">?</div><div class="txt"><small>Para entender</small><b>Como funciona o modelo?</b><span>10 passos rápidos, do problema até o resultado no Excel Solver.</span><em class="go">Começar o tour →</em></div></div>
      <ol class="band-bubbles">${['Cenário', 'Dados', 'Encaixe', 'Regras', 'Solver', 'Resultado'].map((t, k) => `<li><i>${k + 1}</i><small>${t}</small></li>`).join('')}</ol>
    </a>
    <div class="crowd">
      <div class="crowd-h"><b>Participantes do Ciclo 1</b><span>Toque em alguém para ver a tela dessa pessoa</span></div>
      <div class="crowd-g">${PEOPLE.map((p, i) => `<button class="pp ${p.D ? '' : 'off'}" data-act="me" data-v="${i}" title="${p.id}${p.D ? '' : ' · indisponível'}"><span class="ring-av">${personaSvg(i, 52)}</span><small>${p.id}</small></button>`).join('')}</div>
    </div>
    <div class="strip"><span><b>${PEOPLE.length}</b> participantes</span><span><b>${PATHS.length}</b> caminhos</span><span><b>${res.par.cap.reduce((a, z) => a + z, 0)}</b> vagas</span><span><b>${res.allocated}/${PEOPLE.length}</b> com indicação no ${scenarioId === 'CUSTOM' ? 'cenário personalizado' : scenarioId}</span></div>
  </section>`;
}

// ---------------- tour: como funciona o modelo ----------------
function tourSteps() {
  const { res } = current();
  const best = bestIndividual(res.M);
  const first = res.alloc.filter((a, i) => a >= 0 && a === best[i]).length;
  const nE = res.M.flat().filter((c) => c.E).length;
  const ex = res.M[1][1];
  return [
    { t: 'O cenário', s: 'O Career Circles é um programa de carreira de uma multinacional de tecnologia. No fim de cada ciclo, cada participante precisa de um próximo passo.',
      v: `<div class="doors mini">${PATHS.map((p, j) => `<div class="door" style="background:${p.color}"><b>${p.name}</b><div class="cap">${res.par.cap[j]}</div><small>vagas</small></div>`).join('')}</div>`, l: ['#/participantes', 'Ver os participantes'] },
    { t: 'O que sabemos de cada pessoa', s: 'Para cada caminho: o interesse (0 a 5), se cumpre o pré-requisito, se está disponível e qual é o objetivo de carreira.',
      v: `<div class="tour-person">${personaSvg(10, 72)}<div><b>CC011</b><div class="small muted">Objetivo: Networking</div><div class="small">Interesse em Líder CC: <b>4</b> · pré-requisito: <b>sim</b></div></div></div>`, l: ['#/participantes', 'Tabela completa'] },
    { t: 'A nota de encaixe', s: 'Cada par pessoa × caminho ganha uma nota de 0 a 100: metade vem do interesse, 35% do alinhamento com o objetivo e 15% do pré-requisito.',
      v: `<div class="formula">${tex('S_{ij} = 0{,}50\\,(20 I_{ij}) + 0{,}35\\,A_{ij} + 0{,}15\\,(100 R_{ij})')}</div><p class="small">Exemplo: CC002 como Mentor = <b>${fmt(ex.S)}</b>. O custo é ${T('C = 100 - S')} = ${fmt(ex.C)}.</p>`, l: ['#/compatibilidade', 'Ver todas as notas'] },
    { t: 'Quem pode ir para onde', s: 'Um par só vale se a pessoa tem algum interesse, cumpre o pré-requisito, está disponível e o caminho está aberto no ciclo.',
      v: `<div class="big-num"><b>${nE}</b><span>de 80 pares são permitidos</span></div>`, l: ['#/modelo', 'Elegibilidade no modelo'] },
    { t: 'A decisão é sim ou não', s: 'Para cada par, o modelo decide 1 (indica) ou 0 (não indica). Pessoa não se divide: por isso é Programação Linear Inteira Binária.',
      v: `<div class="formula">${tex('x_{ij} \\in \\{0,1\\} \\quad (80\\ \\text{variáveis})')}</div>`, l: ['#/modelo', 'Variável de decisão'] },
    { t: 'O objetivo', s: 'Primeiro, atender o máximo de pessoas (cada pessoa sem vaga custa uma multa de 1.700). Depois, o menor desencaixe total.',
      v: `<div class="formula">${tex('\\min Z = \\sum C_{ij}x_{ij} + P\\sum_i \\big(1-\\sum_j x_{ij}\\big)')}</div>`, l: ['#/modelo', 'Função objetivo'] },
    { t: 'As regras', s: 'No máximo um caminho por pessoa, nenhum caminho passa das vagas, só pares permitidos, e cada decisão é 0 ou 1.',
      v: `<div class="rules">${[
        ['R1', '\\sum_j x_{ij} \\le 1', 'No máximo 1 caminho por pessoa'],
        ['R2', '\\sum_i x_{ij} \\le V_j', 'Nenhum caminho passa das vagas'],
        ['R3', 'x_{ij} \\le E_{ij}', 'Só pares permitidos'],
        ['R4', 'x_{ij} \\in \\{0,1\\}', 'Decisão é sim ou não'],
      ].map(([k, f, d]) => `<div class="rule"><b class="rk">${k}</b><div class="rf">${T(f)}</div><small>${d}</small></div>`).join('')}</div>`, l: ['#/modelo', 'Restrições e limites laterais'] },
    { t: 'Rodando no Excel Solver', s: 'A planilha monta as notas e as matrizes. O Solver minimiza Z (célula B70) mudando as 80 células de decisão, com as 4 restrições.',
      v: `<div class="solver-mini"><div><small>Objetivo</small><b>$B$70 · Mín.</b></div><div><small>Variáveis</small><b>$B$46:$F$61</b></div><div><small>Método</small><b>LP Simplex + bin</b></div></div>`, l: ['#/excel-solver', 'Configuração completa'] },
    { t: 'O resultado', s: `${res.allocated} de ${PEOPLE.length} pessoas recebem um caminho, ${first} com a 1ª opção. Todas as vagas são usadas.`,
      v: `<div class="big-num"><b>${res.allocated}/${PEOPLE.length}</b><span>com indicação · Z = ${fmt(res.Z)}</span></div>`, l: ['#/otimizacao', 'Análise crítica'] },
    { t: 'E se mudar alguma coisa?', s: 'Testamos 6 cenários e a sensibilidade de cada vaga. A vaga extra que mais vale é a de Líder CC; cortar qualquer vaga deixa alguém de fora.',
      v: `<div class="scen-mini">${SCENARIOS.map((sc) => { const r = solve(withParams(sc.params)); return `<div><small>${sc.id}</small><i style="height:${r.allocated * 6}px"></i><b>${r.allocated}</b></div>`; }).join('')}</div>`, l: ['#/cenarios', 'Cenários e sensibilidade'] },
  ];
}
function pageTour() {
  const steps = tourSteps(); const k = Math.min(ui.tour, steps.length - 1); const st = steps[k];
  const last = k === steps.length - 1;
  return `
  <h1 style="margin-bottom:6px">Como funciona o modelo?</h1>
  <p class="lead">Dez passos, do problema ao resultado. Clique nas bolhas ou use Próximo.</p>
  <ol class="bubbles">${steps.map((s, i) => `<li><button data-act="tour" data-v="${i}" class="${i === k ? 'on' : i < k ? 'past' : ''}" aria-current="${i === k ? 'step' : 'false'}" title="${s.t}"><span>${i + 1}</span></button><small>${s.t}</small></li>`).join('')}</ol>
  <div class="tour-card">
    <div class="tc-text"><div class="tag">Passo ${k + 1} de ${steps.length}</div><h2>${st.t}</h2><p>${st.s}</p><a href="${st.l[0]}">${st.l[1]} →</a></div>
    <div class="tc-vis">${st.v}</div>
  </div>
  <div class="tour-nav">
    <button class="btn big light" data-act="tour" data-v="${Math.max(0, k - 1)}" ${k === 0 ? 'disabled' : ''}>← Anterior</button>
    ${last ? `<div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn big" href="#/meu-proximo-passo">Ver como colaborador</a><a class="btn big light" href="#/painel">Ver como coordenador</a></div>` : `<button class="btn big" data-act="tour" data-v="${k + 1}">Próximo →</button>`}
  </div>`;
}

function pagePeople() {
  return `
  <h1>Participantes</h1>
  <p class="lead">16 perfis simulados (Ciclo 1), inspirados em uma base de Mentoring maquiada. Interesse de 0 a 5 e pré-requisito 0/1 para cada caminho.</p>
  <div class="tablewrap"><table>
    <thead><tr><th>ID</th><th>Grupo</th><th>Região</th><th>Objetivo prioritário</th><th class="c">Disp.</th>${PATHS.map((p) => `<th class="c">${p.short}<br><span style="font-weight:500">I / R</span></th>`).join('')}</tr></thead>
    <tbody>${PEOPLE.map((p) => `<tr class="${p.D ? '' : 'hl'}"><td><span class="chip-id"><span class="mini-av">${personaSvg(PEOPLE.indexOf(p), 28)}</span><b>${p.id}</b></span></td><td>${p.group}</td><td class="small">${p.region}</td><td class="small">${OBJECTIVES[p.obj].pt}<br><span class="muted">${OBJECTIVES[p.obj].en}</span></td><td class="c">${p.D ? '<span class="pill teal">Sim</span>' : '<span class="pill orange">Não</span>'}</td>${p.I.map((v, j) => `<td class="c">${v} / ${p.R[j]}</td>`).join('')}</tr>`).join('')}</tbody>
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
    return `<td><div class="cell ${res.alloc[i] === j ? 'sel' : ''}" style="background:${bg};color:${t < .45 ? '#fff' : 'var(--ink)'}" title="S = ${fmt(c.S)}">${fmt(c.C)}</div></td>`;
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


// ---------------- colaborador: meu próximo passo ----------------
const GROUP_COLORS = ['#0F5F58', '#2A3C6B', '#8A3A12', '#5B4A8A'];
function avatarHtml(p, size = 72) {
  const i = PEOPLE.indexOf(p);
  return `<div class="avatar" style="width:${size}px;height:${size}px">${personaSvg(i, size, 'Avatar de ' + p.id)}</div>`;
}
function reasonNot(i, j, res) {
  const p = PEOPLE[i], c = res.M[i][j], par = res.par;
  if (!p.D) return 'você está indisponível neste ciclo';
  if (!c.open) return 'fechado neste ciclo';
  if (p.I[j] < par.imin) return p.I[j] === 0 ? 'você marcou interesse 0' : `interesse abaixo do mínimo (${par.imin})`;
  if (!p.R[j]) return 'falta pré-requisito';
  return '';
}
function pageMe() {
  const { res } = current();
  const i = ui.me, p = PEOPLE[i], par = res.par, M = res.M, j = res.alloc[i];
  const best = bestIndividual(M), b = best[i];
  const st = ui.status[i] || null;
  const sel = `<label class="pick">Ver como <select id="me-sel" class="who-sel">${PEOPLE.map((q, k) => `<option value="${k}" ${k === i ? 'selected' : ''}>${q.id}</option>`).join('')}</select></label>`;
  const head = (title) => `<div class="who">${avatarHtml(p)}<div><div class="meta">Participante ${p.id} · ${p.job} · ${p.region} · objetivo: <b style="color:var(--ink)">${OBJECTIVES[p.obj].pt}</b></div><h1>${title}</h1></div>${sel}</div>`;
  const ranked = PATHS.map((_, k) => k).sort((a, z) => (M[i][z].E - M[i][a].E) || (M[i][z].S - M[i][a].S));
  const options = `<div class="panel"><h3>Seu encaixe em cada caminho</h3>${ranked.map((k) => {
    const c = M[i][k];
    const note = !c.E ? reasonNot(i, k, res) : k === j ? 'Sua indicação' : k === b ? 'Melhor encaixe · vagas preenchidas neste ciclo' : 'Elegível';
    return `<div class="opt"><div class="row"><span>${dot(k)}<b>${PATHS[k].name}</b></span><b>${c.E ? fmt(c.S) : '—'}</b></div><div class="track"><i style="width:${c.E ? c.S : 0}%;background:${PATHS[k].color}"></i></div><small>${note}</small></div>`;
  }).join('')}<p class="small" style="margin:12px 0 0"><a href="#/modelo">Como esse encaixe é calculado →</a></p></div>`;
  const cycle = `<div class="panel"><h3>Seu ciclo</h3><div class="steps5">
    <div><i style="background:var(--teal)"></i><b>Inscrição</b><span class="muted">concluída</span></div>
    <div><i style="background:var(--teal)"></i><b>Rodas de conversa</b><span class="muted">concluídas</span></div>
    <div><i style="background:var(--orange)"></i><b>Indicação</b><span style="color:var(--orange);font-weight:600">você está aqui</span></div>
    <div><i></i><b>Início do caminho</b><span class="muted">após o aceite</span></div>
    <div><i></i><b>Próximo ciclo</b><span class="muted">nova indicação</span></div></div></div>`;

  if (j < 0) {
    const why = !p.D ? 'Você marcou indisponibilidade para este ciclo, então o modelo não fez indicação. Nada se perdeu: seu perfil entra de novo no próximo ciclo.' : 'Todos os caminhos em que você é elegível ficaram com as vagas preenchidas por encaixes melhores neste ciclo.';
    return `${head('Neste ciclo, você não recebeu indicação.')}
    <div class="split"><div class="a"><div class="panel"><h2>Por quê?</h2><p>${why}</p><div class="actions"><button class="btn big" data-act="status" data-v="talk">Quero conversar com a coordenação</button></div>
    ${st === 'talk' ? `<div class="done" style="background:var(--blue-bg);margin-top:12px"><span><b>Pedido enviado.</b> A coordenação vai entrar em contato.</span><button data-act="status" data-v="">Desfazer</button></div>` : ''}</div>${cycle}</div>
    <div class="b">${options}</div></div>`;
  }

  const c = M[i][j], [wI, wA, wR] = par.weights;
  const parts = [
    ['Seu interesse', `(você marcou ${p.I[j]} de 5)`, wI * 20 * p.I[j], wI * 100],
    ['Alinhamento com o seu objetivo', `(${OBJECTIVES[p.obj].pt})`, wA * c.A, wA * 100],
    ['Pré-requisitos', p.R[j] ? '(você cumpre)' : '(não cumpre)', wR * 100 * p.R[j], wR * 100],
  ];
  const col = PATHS[j].color, isBest = b === j;
  let why = '';
  if (!isBest && b >= 0) {
    const contenders = best.filter((x) => x === b).length;
    const cap2 = [...par.cap]; cap2[b] += 1;
    const next = solve(withParams({ ...par, cap: cap2 })).alloc[i] === b;
    why = `<div class="panel warm"><h3>E a sua 1ª opção, ${PATHS[b].name}?</h3>
      <p class="small">${PATHS[b].name} teria o melhor encaixe para você (${fmt(M[i][b].S)}). Mas havia <b>${par.cap[b]} ${par.cap[b] === 1 ? 'vaga' : 'vagas'}</b> e <b>${contenders} pessoas</b> com ela como melhor opção.</p>
      <p class="small">O modelo distribui as vagas para o grupo todo ter o melhor encaixe possível. A diferença para você foi de ${fmt(M[i][b].S - c.S)} pontos de encaixe.</p>
      ${next ? `<div style="background:var(--card);border-radius:12px;padding:12px 14px" class="small"><b style="color:var(--gold)">Você é a próxima indicação.</b> Se uma vaga extra de ${PATHS[b].name} abrir neste ciclo, o modelo indica você.</div>` : ''}</div>`;
  }
  const status = st === 'accepted'
    ? `<div class="done" style="background:var(--teal-bg)"><span><b>Indicação aceita.</b> A coordenação recebe a confirmação e libera seu início.</span><button data-act="status" data-v="">Desfazer</button></div>`
    : st === 'talk'
      ? `<div class="done" style="background:var(--blue-bg)"><span><b>Pedido enviado.</b> A coordenação vai marcar uma conversa. Se você recusar, o modelo roda de novo sem esse par.</span><button data-act="status" data-v="">Desfazer</button></div>`
      : `<div class="actions"><button class="btn big" data-act="status" data-v="accepted">Aceitar indicação</button><button class="btn big light" data-act="status" data-v="talk">Quero conversar com a coordenação</button></div><div class="small muted">A indicação é uma sugestão: você pode recusar.</div>`;
  return `${head(isBest ? 'Boa notícia: você ficou com a sua 1ª opção.' : 'Seu próximo passo está pronto.')}
  <div class="split"><div class="a">
    <div class="rec"><div class="top" style="background:${col}"><div><div class="lbl">Indicação do ciclo</div><div class="path">${PATHS[j].name}</div><p>${PATHS[j].desc}</p></div>
      <div class="ring" style="background:conic-gradient(#fff 0 ${c.S}%, rgba(255,255,255,.25) 0)" role="img" aria-label="Encaixe de ${fmt(c.S)} de 100"><div style="background:${col}"><b>${Math.round(c.S)}</b><span>de 100</span></div></div></div>
      <div class="body"><h3 style="margin:0">Por que esse caminho combina com você</h3>
        ${parts.map(([l, h, v, m]) => `<div class="part"><div class="row"><span>${l} <span class="muted">${h}</span></span><b>${fmt(v)} / ${fmt(m, 0)}</b></div><div class="track"><i style="width:${m ? (v / m) * 100 : 0}%;background:${col}"></i></div></div>`).join('')}
        ${status}</div></div>
    ${cycle}</div>
    <div class="b">${why}${options}</div></div>`;
}

// ---------------- coordenação: painel do ciclo ----------------
function pagePanel() {
  const { res, alt } = current();
  const par = res.par, M = res.M, best = bestIndividual(M);
  const allocIdx = res.alloc.map((_, i) => i).filter((i) => res.alloc[i] >= 0);
  const first = allocIdx.filter((i) => res.alloc[i] === best[i]).length;
  const meanS = res.allocated ? 100 - res.cost / res.allocated : 0;
  const full = res.used.filter((u, j) => par.cap[j] > 0 && u >= par.cap[j]).length;
  const board = PATHS.map((p, j) => {
    const ids = PEOPLE.map((_, i) => i).filter((i) => res.alloc[i] === j);
    return `<div class="col"><div class="hd" style="background:${p.color}"><b>${p.name}</b><small>${res.used[j]} de ${par.cap[j]} vagas</small></div><div class="bd">${ids.map((i) => {
      const f = best[i] === j;
      return `<div class="chip"><div class="row"><a href="#/meu-proximo-passo" data-act="me" data-v="${i}" class="chip-id"><span class="mini-av">${personaSvg(i, 26)}</span><b>${PEOPLE[i].id}</b></a><b>${fmt(M[i][j].S)}</b></div><small style="color:${f ? 'var(--teal)' : 'var(--orange)'}">${f ? '1ª opção' : '2ª opção ou mais'}</small></div>`;
    }).join('') || '<small class="muted">Nenhuma indicação</small>'}</div></div>`;
  }).join('');
  const alerts = [];
  PEOPLE.forEach((p, i) => { if (res.alloc[i] < 0) alerts.push(`<div class="alert" style="background:var(--orange-bg)"><b>${p.id} sem indicação.</b> ${p.D ? 'Não houve vaga elegível suficiente.' : 'Indisponível no ciclo (D = 0). Não faltou vaga: reavaliar no próximo ciclo.'}</div>`); });
  PATHS.forEach((p, j) => {
    const want = best.filter((x) => x === j).length;
    if (want > par.cap[j]) {
      const moved = allocIdx.filter((i) => best[i] === j && res.alloc[i] !== j);
      alerts.push(`<div class="alert" style="background:var(--gold-bg)"><b>${p.name} disputado.</b> ${want} pessoas com a 1ª opção para ${par.cap[j]} ${par.cap[j] === 1 ? 'vaga' : 'vagas'}.${moved.length ? ` ${moved.map((i) => `${PEOPLE[i].id} foi para ${PATHS[res.alloc[i]].name} (−${fmt(M[i][j].S - M[i][res.alloc[i]].S)})`).join('; ')}.` : ''}</div>`);
    }
  });
  if (alt) alerts.push(`<div class="alert" style="background:var(--blue-bg)"><b>Empate possível.</b> ${alt.diff.map((i) => PEOPLE[i].id).join(' e ')} podem trocar de caminho com o mesmo resultado. Você decide.</div>`);
  // simulador
  const sj = ui.simJ, sd = ui.simD;
  const cap2 = [...par.cap]; cap2[sj] = Math.max(0, cap2[sj] + sd);
  const r2 = solve(withParams({ ...par, cap: cap2 }));
  const dC = r2.cost - res.cost;
  const lost = PEOPLE.map((_, i) => i).filter((i) => res.alloc[i] >= 0 && r2.alloc[i] < 0);
  const gained = PEOPLE.map((_, i) => i).filter((i) => r2.alloc[i] === sj && res.alloc[i] !== sj && res.alloc[i] >= 0 && best[i] === sj);
  let simText;
  if (cap2[sj] === par.cap[sj]) simText = 'O caminho já está com 0 vagas.';
  else if (lost.length) simText = `${lost.map((i) => PEOPLE[i].id).join(', ')} ${lost.length > 1 ? 'ficam' : 'fica'} sem indicação.`;
  else if (r2.allocated > res.allocated) simText = `Mais ${r2.allocated - res.allocated} ${r2.allocated - res.allocated > 1 ? 'pessoas recebem' : 'pessoa recebe'} indicação.`;
  else if (Math.abs(dC) < 1e-9) simText = 'Nada muda. Nenhum participante ganharia com essa vaga.';
  else simText = `O encaixe do grupo melhora ${fmt(-dC)} pontos.${gained.length ? ` ${gained.map((i) => PEOPLE[i].id).join(', ')} passa para a 1ª opção.` : ''}`;
  return `
  <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-bottom:18px">
    <div><div class="muted small">${scenarioLabel()} · ${PEOPLE.length} participantes · ${PATHS.length} caminhos · ${par.cap.reduce((a, z) => a + z, 0)} vagas</div><h1 style="margin:4px 0 0">Indicações prontas para revisão</h1></div>
    ${ui.approved ? `<button class="btn big" style="background:var(--teal-bg);color:var(--ink)" data-act="approve" data-v="0">Indicações enviadas · desfazer</button>` : `<button class="btn big" data-act="approve" data-v="1">Aprovar e enviar ${res.allocated} indicações</button>`}
  </div>
  <div class="grid g4">
    ${kpi(`${res.allocated}/${PEOPLE.length}`, 'com indicação', `cobertura de ${pct(res.coverage)}`, 'ok')}
    ${kpi(fmt(meanS), 'encaixe médio (de 100)', 'score S médio dos indicados')}
    ${kpi(int(first), 'receberam a 1ª opção', `${res.allocated - first} ficaram com outra opção`)}
    ${kpi(`${full}/${PATHS.length}`, 'caminhos lotados', `Z = ${fmt(res.Z)}`)}
  </div>
  <div class="board" style="margin-top:18px" aria-label="Indicações por caminho">${board}</div><p class="small muted" style="margin:8px 0 18px">Clique em um participante para ver a tela dele.</p>
  <div class="grid g2" style="align-items:start">
    <div class="panel"><h3>Precisa da sua atenção</h3>${alerts.join('') || '<p class="small muted">Nada pendente.</p>'}</div>
    <div class="sim"><h2>E se eu mudar uma vaga?</h2>
      <div class="pills" role="group" aria-label="Caminho">${PATHS.map((p, j) => `<button data-act="simj" data-v="${j}" aria-pressed="${j === sj}">${p.short}</button>`).join('')}</div>
      <div class="pm"><button class="p" data-act="simd" data-v="1" aria-pressed="${sd > 0}">+1 vaga</button><button class="m" data-act="simd" data-v="-1" aria-pressed="${sd < 0}">−1 vaga</button></div>
      <div class="out"><small>${PATHS[sj].name}: ${par.cap[sj]} → ${cap2[sj]} vagas</small><div class="n"><div><b>${r2.allocated}/${PEOPLE.length}</b><small>com indicação</small></div><div><b>${fmt(r2.Z)}</b><small>Z (hoje ${fmt(res.Z)})</small></div></div>${simText}</div>
    </div>
  </div>`;
}

window.__setScen = (id) => { scenarioId = id; location.hash = '#/otimizacao'; render(); };
shell();
window.addEventListener('hashchange', render);
render();
