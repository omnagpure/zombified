// Configuration for the Cloudflare adapter (@opennextjs/cloudflare).
// We use the defaults on purpose: the R2 cache from the official template needs
// a payment method on the Cloudflare account, and our pages are mostly dynamic
// (feeds and likes change all the time), so we don't need it.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({});
