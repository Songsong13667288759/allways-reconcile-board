// Host entry for AllWays Reconcile Board v6.0.0 — a native DeepSeek Harness
// bundle that composes reconciliation, context, workbench, market and security surfaces.
import { API_PREFIX, createNodeHandler } from './lib/server.js';
import { registerAllTools } from './lib/tools.js';
import { PRODUCT_VERSION } from './lib/capabilities.js';

export const name = 'allways-reconcile-board';
export const inject = ['webServer', 'sessions', 'tools'];

export function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: API_PREFIX,
    auth: 'required',
    handler: createNodeHandler(ctx),
  }));
  ctx.effect(() => registerAllTools(ctx));
  console.info(`[allways-reconcile-board] v${PRODUCT_VERSION} host ready at ` + API_PREFIX);
}
