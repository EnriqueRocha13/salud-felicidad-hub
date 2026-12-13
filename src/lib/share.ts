import brandShareAsset from "@/assets/salud-felicidad-compartir.png.asset.json";

export const PUBLIC_SHARE_ORIGIN = "https://saludfelicidad.store";
export const BRAND_SHARE_IMAGE_WIDTH = 2400;
export const BRAND_SHARE_IMAGE_HEIGHT = 1260;

/** Public links always lead to the published store, including shares from preview. */
export function getProductShareUrl(productId: string) {
  const base = import.meta.env.VITE_SUPABASE_URL;
  const params = new URLSearchParams({ id: productId, origin: PUBLIC_SHARE_ORIGIN });
  return `${base}/functions/v1/share-product?${params}`;
}

/** Imagen de marca usada como miniatura en todas las redes (Teams, Zoom, WhatsApp, etc.). */
export const BRAND_SHARE_IMAGE_URL =
  `${PUBLIC_SHARE_ORIGIN}${brandShareAsset.url}`;

/** Builds the share image URL for a product (marca Salud=Felicidad();). */
export function getProductShareImageUrl(_productId?: string) {
  return BRAND_SHARE_IMAGE_URL;
}


