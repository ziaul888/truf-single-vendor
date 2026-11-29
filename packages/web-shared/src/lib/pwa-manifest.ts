import type { MetadataRoute } from "next";

export function manifestResponse(manifest: MetadataRoute.Manifest) {
  return Response.json(manifest, {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8" },
  });
}
