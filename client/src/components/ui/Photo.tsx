// Photos in several sizes and formats (made by scripts/optimise_images.py).
// The browser picks the smallest file that is still sharp on its screen, in
// AVIF where supported, then WebP, then JPEG.

type Photo = { base: string; widths: number[]; width: number; height: number }

export const PHOTOS = {
  materialReels: { base: '/media/material_reels', widths: [800, 1200, 1700], width: 1700, height: 1133 },
  pressLine: { base: '/media/factory_press_line', widths: [800, 1200, 1900], width: 1900, height: 1267 },
} satisfies Record<string, Photo>

export const PRODUCT_PHOTOS: Record<string, Photo> = {
  'centre-seal-pouches': { base: '/media/products/centre-seal-pouches', widths: [480, 800, 1200], width: 1200, height: 800 },
  'three-side-seal-pouches': { base: '/media/products/three-side-seal-pouches', widths: [480, 800, 1200], width: 1200, height: 800 },
  'stand-up-pouches': { base: '/media/products/stand-up-pouches', widths: [480, 800, 1200], width: 1200, height: 797 },
  'zipper-pouches': { base: '/media/products/zipper-pouches', widths: [480, 800, 1200], width: 1200, height: 1600 },
  'large-pouches': { base: '/media/products/large-pouches', widths: [480, 800, 1200], width: 1200, height: 1906 },
  'three-layer-laminated-pouches': { base: '/media/products/three-layer-laminated-pouches', widths: [480, 800, 1200], width: 1200, height: 1683 },
  'shopping-bags': { base: '/media/products/shopping-bags', widths: [480, 800, 1200], width: 1200, height: 1800 },
}

const srcSet = (photo: Photo, ext: string) => photo.widths.map((w) => `${photo.base}-${w}.${ext} ${w}w`).join(', ')

/** The <source> elements to place in a <picture> before its <img>. */
export function PhotoSources({ photo, sizes }: { photo: Photo; sizes: string }) {
  return (
    <>
      <source type="image/avif" srcSet={srcSet(photo, 'avif')} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet(photo, 'webp')} sizes={sizes} />
    </>
  )
}

/** Attributes for the <img> itself: the JPEG sizes, for browsers without AVIF or WebP. */
export function photoImg(photo: Photo, sizes: string) {
  return {
    src: `${photo.base}-${photo.widths[1] ?? photo.widths[0]}.jpg`,
    srcSet: srcSet(photo, 'jpg'),
    sizes,
    width: photo.width,
    height: photo.height,
  }
}
