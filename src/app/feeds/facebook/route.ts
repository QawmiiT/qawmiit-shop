import { productFeedXml } from "@/lib/feed";

export async function GET() {
  return new Response(await productFeedXml(), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
