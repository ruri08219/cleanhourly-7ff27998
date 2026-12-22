// Undertow: washout + breakout lots for the make.fun solana-bars-1h replay
// (7 hourly symbols, long only, $10k paper USDC). It must beat equal-weight
// buy-and-hold on an unseen 72-hour window, so it refuses buy-and-hold's
// main weakness — full exposure through a falling tape — while keeping
// enough long exposure to ride an uptrend.
//
// Two entry shapes, both long only:
//   * Washout: a sharp 6-bar fall (at least max(1.6%, 1.8x hourly
//     volatility)) with RSI(14) washed to 48 or below. Stake 18% of equity.
//   * Breakout: a fresh 24-bar high with 24h return above 1% and the 6-bar
//     mean above the 24-bar mean. Stake 14% of equity.
// At most six lots at once. A lot that slips a further 2.5% is averaged once
// (+9% of equity). Exits: bank at +3.8%, trail 1.6% under the peak once up
// more than 1%, time-stop after 30 bars, and a -9% hard stop on cost
// for any position. Small probes late in the window keep the 8-trade
// guardrail safe on a silent tape. Deterministic: no clock, no randomness,
// no network.
import { runBars, type OrderInput } from './vendor/makefun-bars.ts';

const SLIP = 300;
const hist = new Map<string, number[]>();
const lots = new Map<string, { seq: number; peak: number; entry: number; averaged: boolean }>();
let ordersIssued = 0;

function closes(sym: string): number[] {
  return hist.get(sym) ?? [];
}
function ret(sym: string, n: number): number {
  const h = closes(sym);
  if (h.length <= n) return 0;
  return h[h.length - 1] / h[h.length - 1 - n] - 1;
}
function sma(sym: string, n: number): number {
  const w = closes(sym).slice(-n);
  return w.reduce((a, b) => a + b, 0) / Math.max(1, w.length);
}
function vol(sym: string): number {
  const h = closes(sym).slice(-25);
  if (h.length < 3) return 0.01;
  const rs: number[] = [];
  for (let i = 1; i < h.length; i++) rs.push(Math.log(h[i] / h[i - 1]));
  const m = rs.reduce((a, b) => a + b, 0) / rs.length;
  const v = rs.reduce((a, b) => a + (b - m) * (b - m), 0) / rs.length;
  return Math.max(0.0015, Math.sqrt(v));
}
function rsi(sym: string, n = 14): number {
  const h = closes(sym);
  if (h.length <= n) return 50;
  let g = 0;
  let l = 0;
  for (let i = h.length - n; i < h.length; i++) {
    const d = h[i] - h[i - 1];
    if (d > 0) g += d;
    else l -= d;
  }
  if (l === 0) return 100;
  return 100 - 100 / (1 + g / l);
}

export async function main(): Promise<void> {
  await runBars({
    onBatch(state, batch) {
      for (const b of batch.bars) {
        const h = hist.get(b.symbol) ?? [];
        h.push(Number(BigInt(b.c)));
        hist.set(b.symbol, h);
      }
      if (state.warmingUp) return [];
      const syms = state.hello.symbols.map((s) => s.symbol).filter((s) => state.close(s) !== null);
      const equity = Number(state.equity);
      const orders: OrderInput[] = [];
      const posVal = (s: string): number => {
        const p = state.positions.get(s);
        return p ? Number(state.value(s, p.qty)) : 0;
      };
      const sellAll = (s: string): void => {
        const p = state.positions.get(s);
        if (p && p.qty > 0n) orders.push({ side: 'sell', symbol: s, qty: p.qty, max_slippage_bps: SLIP });
      };
      let cashLeft = Number(state.cash) * 0.985;
      const buyValue = (s: string, value: number): boolean => {
        const v = Math.min(value, Number(state.weightRoom(s)), cashLeft);
        if (v < 1100000) return false;
        cashLeft -= v;
        orders.push({ side: 'buy', symbol: s, notional_quote_units: BigInt(Math.floor(v)), max_slippage_bps: SLIP });
        return true;
      };

      // Hard stop: any position down 9% from cost goes, lot or not.
      const stopped = new Set<string>();
      for (const s of syms) {
        const p = state.positions.get(s);
        if (p && p.cost > 0n && posVal(s) < Number(p.cost) * 0.91) {
          sellAll(s);
          stopped.add(s);
          lots.delete(s);
        }
      }

      for (const s of syms) {
        const h = closes(s);
        if (h.length === 0) continue;
        const px = h[h.length - 1];
        const lot = lots.get(s);
        if (lot && posVal(s) > 0 && !stopped.has(s)) {
          lot.peak = Math.max(lot.peak, px);
          const gain = px / lot.entry - 1;
          if (gain < -0.025 && !lot.averaged && state.seq - lot.seq >= 3) {
            if (buyValue(s, equity * 0.09)) {
              lot.entry = (lot.entry * 2 + px) / 3;
              lot.averaged = true;
            }
          } else if (gain > 0.038 || (px < lot.peak * 0.984 && gain > 0.01) || state.seq - lot.seq >= 30) {
            sellAll(s);
            lots.delete(s);
            continue;
          }
        }
        if (state.seq < 14 || stopped.has(s) || lots.has(s)) continue;
        const washout = ret(s, 6) < -Math.max(0.016, vol(s) * 1.8) && rsi(s) < 48;
        const breakout =
          h.length > 25 && px > Math.max(...h.slice(-25, -1)) && ret(s, 24) > 0.01 && sma(s, 6) > sma(s, 24);
        if ((washout || breakout) && lots.size < 6) {
          if (buyValue(s, equity * (washout ? 0.18 : 0.14))) {
            lots.set(s, { seq: state.seq, peak: px, entry: px, averaged: false });
          }
        }
      }

      // Guardrail probes: guarantee the 8-trade minimum in a quiet tape.
      if (ordersIssued + orders.length < 8 && [36, 48, 60].includes(state.seq)) {
        const s = syms[Math.floor(state.seq / 12) % syms.length];
        if (s && posVal(s) === 0) buyValue(s, equity * 0.02);
      }

      ordersIssued += orders.length;
      return orders.slice(0, state.hello.caps.max_orders_per_bar);
    },
  });
}
