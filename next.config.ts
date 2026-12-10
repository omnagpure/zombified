import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  // Cache Components is a newer Next.js feature that the Cloudflare adapter
  // does not fully support yet, so we keep it switched off.
  cacheComponents: false,

  images: {
    // Cloudflare's image-resizing service is a paid add-on. Cover images are
    // served straight from Supabase Storage instead, without resizing.
    unoptimized: true,
  },

  // Tailwind CSS is processed by its Turbopack loader (set up by create-next-app).
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

// Lets `npm run dev` use Cloudflare features (like env bindings) locally.
initOpenNextCloudflareForDev();
