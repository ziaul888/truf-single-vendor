import { appIcons } from "@/lib/app-icons";
import { PRODUCT_NAME } from "@/lib/product-name";
import { manifestResponse } from "@/lib/pwa-manifest";
import { getPlatformBranding } from "@/services/platform-branding";

export async function GET() {
  const { title } = await getPlatformBranding();
  return manifestResponse({
    id: "/platform",
    name: title,
    short_name: `${PRODUCT_NAME} Platform`,
    description: "Manage venues, plans and subscriptions on the turfOps platform.",
    start_url: "/platform",
    scope: "/platform",
    display: "standalone",
    background_color: "#0b2612",
    theme_color: "#0b2612",
    icons: appIcons("/platform/app-icon"),
  });
}
