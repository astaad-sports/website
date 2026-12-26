// Written by `opennextjs-cloudflare build`.
declare module "*/.open-next/worker.js" {
  const site: { fetch(request: Request, env: CloudflareEnv, ctx: unknown): Promise<Response> };
  export default site;
  export const DOQueueHandler: unknown;
  export const DOShardedTagCache: unknown;
}
