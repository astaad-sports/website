import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";
import doShardedTagCache from "@opennextjs/cloudflare/overrides/tag-cache/do-sharded-tag-cache";

import { patientCache, patientTags } from "./worker/patient";

// Where Next's data cache lives on Cloudflare: the catalogue, reviews and share
// pictures in R2, and which tags an admin change has cleared in a Durable
// Object (one shard is plenty for this store).
export default defineCloudflareConfig({
  incrementalCache: patientCache(r2IncrementalCache),
  queue: doQueue,
  tagCache: patientTags(doShardedTagCache({ baseShardSize: 1 })),
});
