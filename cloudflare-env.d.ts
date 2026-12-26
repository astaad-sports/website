// What wrangler.jsonc gives the Worker. Merged with the interface
// @opennextjs/cloudflare declares for its own cache bindings.
interface CloudflareEnv {
  MEDIA?: import("@cloudflare/workers-types").R2Bucket;
  HYPERDRIVE?: import("@cloudflare/workers-types").Hyperdrive;
  IMAGES?: import("@cloudflare/workers-types").ImagesBinding;
  SITE_URL?: string;
  DEPLOY_ENV?: string;
  CRON_SECRET?: string;
}
