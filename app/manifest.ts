import type { MetadataRoute } from "next"
import { BRAND } from "@/lib/brand"

/**
 * Manifesto da app web: no iPhone, Safari → Partilhar → "Adicionar ao ecrã
 * principal" instala a BullValue como app (ecrã inteiro, ícone próprio) sem
 * App Store nem conta de programador da Apple. Também serve o Android/Chrome.
 * Servido em /manifest.webmanifest (excluído do middleware de i18n).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: BRAND.name,
    short_name: "BullValue",
    description: "Análise fundamental de ações com 10 anos de dados, DCF e Analista IA. Em português.",
    lang: "pt-PT",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#100f0d",
    theme_color: "#100f0d",
    categories: ["finance", "education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
