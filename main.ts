// Undertow entrypoint: hand control straight to the strategy module,
// which owns the bar loop, lot bookkeeping, and order placement.
import { main as runUndertow } from './strategy.ts';

const undertowRun: Promise<void> = runUndertow();
await undertowRun;
