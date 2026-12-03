// Modelo de Programação Linear Inteira Binária (alocação capacitada) — mesma formulação do Excel Solver.
// Resolvido de forma EXATA como fluxo de custo mínimo (a matriz de restrições é totalmente unimodular,
// então o ótimo do fluxo é inteiro e igual ao ótimo da PLIB). Custos em décimos inteiros: sem erro de arredondamento.
import { PEOPLE, OBJECTIVES, PATHS, BASE } from './data.js';

export const round1 = (v) => Math.round((v + 1e-9) * 10) / 10; // como o ROUND(...;1) do Excel (meio para cima)

export function withParams(over = {}) {
  return { ...BASE, ...over, weights: over.weights || BASE.weights, cap: over.cap || BASE.cap };
}

/** Score S, custo C e elegibilidade E para cada par (i, j). */
export function buildMatrices(par, people = PEOPLE) {
  const [wI, wA, wR] = par.weights;
  return people.map((p) => PATHS.map((_, j) => {
    const open = j === 4 ? (par.cycle === par.marketCycle ? 1 : 0) : 1;
    const A = OBJECTIVES[p.obj].A[j];
    const S = round1(wI * 20 * p.I[j] + wA * A + wR * 100 * p.R[j]);
    const E = p.I[j] >= par.imin && p.R[j] === 1 && p.D === 1 && open === 1 ? 1 : 0;
    return { S, C: round1(100 - S), E, open, A };
  }));
}

// ---------- fluxo de custo mínimo (caminhos mínimos sucessivos, Bellman-Ford) ----------
function minCostFlow(n, edges, s, t, need) {
  const g = Array.from({ length: n }, () => []);
  const E = [];
  for (const [u, v, cap, cost] of edges) {
    g[u].push(E.length); E.push({ v, cap, cost, flow: 0 });
    g[v].push(E.length); E.push({ v: u, cap: 0, cost: -cost, flow: 0 });
  }
  let flow = 0, cost = 0;
  while (flow < need) {
    const dist = Array(n).fill(Infinity), prev = Array(n).fill(-1);
    dist[s] = 0;
    for (let it = 0; it < n; it++) {
      let upd = false;
      for (let u = 0; u < n; u++) {
        if (dist[u] === Infinity) continue;
        for (const ei of g[u]) {
          const e = E[ei];
          if (e.cap - e.flow > 0 && dist[u] + e.cost < dist[e.v]) { dist[e.v] = dist[u] + e.cost; prev[e.v] = ei; upd = true; }
        }
      }
      if (!upd) break;
    }
    if (dist[t] === Infinity) break;
    let v = t;
    while (v !== s) { const ei = prev[v]; E[ei].flow += 1; E[ei ^ 1].flow -= 1; v = E[ei ^ 1].v; }
    flow += 1; cost += dist[t];
  }
  return { E, g, flow, cost };
}

/**
 * Resolve Min Z = Σ C·x + P·Σ(1 − Σ x) s.a. Σ_j x ≤ 1, Σ_i x ≤ V_j, x ≤ E, x ∈ {0,1}.
 * forbid: pares [i, j] proibidos (para buscar ótimos alternativos).
 */
export function solve(par, opts = {}) {
  const people = opts.people || PEOPLE;
  const M = opts.M || buildMatrices(par, people);
  const nP = people.length, nJ = PATHS.length;
  const S = 0, T = 1, pid = (i) => 2 + i, jid = (j) => 2 + nP + j, DUMMY = 2 + nP + nJ;
  const forbid = new Set((opts.forbid || []).map(([i, j]) => i + ':' + j));
  const P10 = Math.round(par.penalty * 10);
  const edges = [];
  for (let i = 0; i < nP; i++) {
    edges.push([S, pid(i), 1, 0]);
    edges.push([pid(i), DUMMY, 1, P10]); // "destino fictício" (u_i = 1)
    for (let j = 0; j < nJ; j++) {
      if (M[i][j].E && !forbid.has(i + ':' + j)) edges.push([pid(i), jid(j), 1, Math.round(M[i][j].C * 10)]);
    }
  }
  for (let j = 0; j < nJ; j++) edges.push([jid(j), T, par.cap[j], 0]);
  edges.push([DUMMY, T, nP, 0]);
  const r = minCostFlow(DUMMY + 1, edges, S, T, nP);
  const x = Array.from({ length: nP }, () => Array(nJ).fill(0));
  for (let i = 0; i < nP; i++) for (const ei of r.g[pid(i)]) {
    const e = r.E[ei];
    if (e.flow === 1 && e.v >= jid(0) && e.v < jid(nJ)) x[i][e.v - jid(0)] = 1;
  }
  const alloc = x.map((row) => row.indexOf(1)); // -1 = sem alocação
  const allocated = alloc.filter((j) => j >= 0).length;
  const cost10 = alloc.reduce((s, j, i) => s + (j >= 0 ? Math.round(M[i][j].C * 10) : 0), 0);
  const cost = cost10 / 10;
  const unassigned = nP - allocated;
  const Z = (cost10 + unassigned * P10) / 10;
  const used = PATHS.map((_, j) => alloc.filter((a) => a === j).length);
  return { par, M, x, alloc, allocated, unassigned, coverage: allocated / nP, cost, Z, W: nP * par.penalty - Z, used, people };
}

/** Procura uma solução ótima diferente (mesmo Z), proibindo um par escolhido de cada vez. */
export function alternativeOptimum(res) {
  for (let i = 0; i < res.alloc.length; i++) {
    const j = res.alloc[i];
    if (j < 0) continue;
    const r2 = solve(res.par, { M: res.M, forbid: [[i, j]], people: res.people });
    if (Math.abs(r2.Z - res.Z) < 1e-6) {
      const diff = r2.alloc.map((a, k) => (a !== res.alloc[k] ? k : -1)).filter((k) => k >= 0);
      return { res: r2, diff };
    }
  }
  return null;
}

/** Melhor opção individual de cada pessoa (menor custo entre os pares elegíveis). */
export function bestIndividual(M) {
  return M.map((row) => {
    let best = -1;
    row.forEach((c, j) => { if (c.E && (best < 0 || c.C < row[best].C)) best = j; });
    return best;
  });
}

/** Folgas das restrições no ótimo. */
export function slacks(res) {
  const nE = res.M.flat().filter((c) => c.E).length;
  const r1 = res.alloc.map((a) => (a >= 0 ? 0 : 1));
  const r2 = res.par.cap.map((c, j) => c - res.used[j]);
  return { eligible: nE, blocked: res.M.length * PATHS.length - nE, r1, r2 };
}

/** Variação do custo ao mudar uma capacidade em ±1. */
export function capacitySensitivity(par, base) {
  return PATHS.map((_, j) => {
    const up = [...par.cap]; up[j] += 1;
    const dn = [...par.cap]; dn[j] = Math.max(0, dn[j] - 1);
    const ru = solve({ ...par, cap: up }), rd = solve({ ...par, cap: dn });
    return { j, plus: { allocated: ru.allocated, dCost: round1(ru.cost - base.cost), dZ: round1(ru.Z - base.Z) }, minus: { allocated: rd.allocated, dCost: round1(rd.cost - base.cost), dZ: round1(rd.Z - base.Z), out: rd.alloc.map((a, i) => (a < 0 && base.alloc[i] >= 0 ? i : -1)).filter((i) => i >= 0) } };
  });
}
