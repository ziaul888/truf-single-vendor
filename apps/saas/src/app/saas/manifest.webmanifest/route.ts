import { appIcons } from "@/lib/app-icons";
import { PRODUCT_NAME } from "@/lib/product-name";
import { manifestResponse } from "@/lib/pwa-manifest";

export function GET() {
  return manifestResponse({
    id: "/saas",
    name: PRODUCT_NAME,
    short_name: PRODUCT_NAME,
    description: "Explore turfOps plans and apply for a turf owner account.",
    start_url: "/saas",
    scope: "/saas",
    display: "standalone",
    background_color: "#0b2612",
    theme_color: "#0b2612",
    icons: appIcons("/saas/app-icon"),
  });
}
