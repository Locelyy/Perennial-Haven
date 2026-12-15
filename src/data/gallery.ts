export interface GalleryItem {
  id: string;
  label: string;
  /** Official gallery photography extracted from Perennial-Haven-Product-Catalogue.pdf */
  imageSrc?: string;
  imageAlt?: string;
  imageFit?: 'cover' | 'contain';
}

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'gallery-flower-basket',
    label: 'Flower Basket',
    imageSrc: '/images/gallery/flower-basket.webp',
    imageAlt: 'Woven flower basket arranged with peach, yellow, and white blooms',
    imageFit: 'contain',
  },
  {
    id: 'gallery-korean-style',
    label: 'Korean Style',
    imageSrc: '/images/gallery/korean-style.webp',
    imageAlt: 'Korean style tall wrapped white and yellow chrysanthemum bouquet',
    imageFit: 'contain',
  },
  {
    id: 'gallery-table-flower-arrangement',
    label: 'Table Flower Arrangement',
    imageSrc: '/images/gallery/table-flower-arrangement.webp',
    imageAlt: 'Table flower arrangement with red roses, berries, pine greenery, and taper candle',
    imageFit: 'contain',
  },
  {
    id: 'gallery-small-bouquet',
    label: 'Small Bouquet',
    imageSrc: '/images/gallery/small-bouquet.webp',
    imageAlt: 'Small peach and white flower bouquet in textured cream wrap',
    imageFit: 'contain',
  },
  {
    id: 'gallery-hampers-flower-basket',
    label: 'Hampers Flower Basket',
    imageSrc: '/images/gallery/hampers-flower-basket.webp',
    imageAlt: 'Hampers flower basket combining purple tulips, pink rose, and bath gift items',
    imageFit: 'contain',
  },
  {
    id: 'gallery-bridal-bouquet',
    label: 'Bridal Bouquet',
    imageSrc: '/images/gallery/bridal-bouquet.webp',
    imageAlt: 'Bridal bouquet of red roses framed with baby breath and sheer ribbon',
    imageFit: 'contain',
  },
  {
    id: 'gallery-cup-and-flower',
    label: 'Cup & Flower',
    imageSrc: '/images/gallery/cup-and-flower.webp',
    imageAlt: 'Pink cup and fresh white chrysanthemum flower gift sets',
    imageFit: 'cover',
  },
  {
    id: 'gallery-flower-lei',
    label: 'Flower Lei',
    imageSrc: '/images/gallery/flower-lei.webp',
    imageAlt: 'Traditional red rose and white jasmine flower lei garland',
    imageFit: 'contain',
  },
];
