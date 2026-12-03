// Testes de aceitação: os números têm de bater com o Excel Solver (planilha v2) e com a validação em Python (PuLP/HiGHS).
import test from 'node:test';
import assert from 'node:assert/strict';
import { solve, withParams, buildMatrices, alternativeOptimum, capacitySensitivity } from '../src/model.js';
import { SCENARIOS, BASE } from '../src/data.js';

const EXPECT = { S0: [15, 217.0, 1917.0], S1: [12, 151.0, 6951.0], S2: [15, 217.0, 1917.0], S3: [13, 202.8, 5302.8], S4: [15, 203.5, 1903.5], S5: [8, 79.1, 13679.1] };

test('elegibilidade: 51 pares elegíveis no S0', () => {
  const M = buildMatrices(withParams());
  assert.equal(M.flat().filter((c) => c.E).length, 51);
  assert.equal(M[11].filter((c) => c.E).length, 0); // CC012 indisponível
  assert.equal(M[1][1].S, 81.3); assert.equal(M[1][1].C, 18.7); // exemplo CC002 Mentor
});

for (const sc of SCENARIOS) {
  test(`cenário ${sc.id}`, () => {
    const r = solve(withParams(sc.params));
    const [n, cost, Z] = EXPECT[sc.id];
    assert.equal(r.allocated, n); assert.equal(r.cost, cost); assert.equal(r.Z, Z);
  });
}

test('S0: W = 16P − Z = 25.283 e vagas lotadas', () => {
  const r = solve(withParams());
  assert.equal(r.W, 25283);
  assert.deepEqual(r.used, [4, 2, 2, 5, 2]);
  assert.equal(r.alloc[11], -1);
});

test('S0 tem ótimo alternativo (CC002/CC010)', () => {
  const alt = alternativeOptimum(solve(withParams()));
  assert.ok(alt);
  assert.deepEqual(alt.diff.sort(), [1, 9]);
});

test('sensibilidade: interesse mínimo', () => {
  const got = [1, 2, 3, 4, 5].map((imin) => solve(withParams({ imin })).allocated);
  assert.deepEqual(got, [15, 15, 15, 13, 7]);
});

test('sensibilidade: +1 / −1 vaga', () => {
  const base = solve(withParams());
  const s = capacitySensitivity(withParams(), base);
  assert.deepEqual(s.map((x) => x.plus.dCost), [-5.2, 0, -9.8, 0, -4.8]);
  assert.ok(s.every((x) => x.minus.allocated === 14));
});

test('sensibilidade: penalidade', () => {
  assert.equal(solve(withParams({ penalty: 40 })).allocated, 15);
  assert.ok(solve(withParams({ penalty: 30 })).allocated < 15);
  assert.equal(BASE.penalty, 1700);
});
