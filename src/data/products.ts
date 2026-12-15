export type ProductCategory = 'bouquet' | 'single' | 'gift';

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  description: string;
  priceLabel: string;
  size?: string;
  /** Catalogue photos; the first is the cover shown on the collection card. */
  images: [ProductImage, ...ProductImage[]];
  /** GLB model path. When set, the detail page opens on a 3D view; otherwise it shows the photos. */
  modelSrc?: string;
  /**
   * Real height of the 3D arrangement (stem end to top), in cm. Used to show it at
   * true scale in a person's hands on the 3D page. Defaults to DEFAULT_BOUQUET_HEIGHT_CM when missing.
   */
  heightCm?: number;
}

/** Bouquet height used for the size preview when a product has no `heightCm`. */
export const DEFAULT_BOUQUET_HEIGHT_CM = 40;

export interface ProductImage {
  src: string;
  alt: string;
  fit: 'cover' | 'contain';
}

export interface CategoryInfo {
  id: ProductCategory;
  label: string;
  summary: string;
  coverSrc: string;
  coverAlt: string;
  coverFit: 'cover' | 'contain';
}

export const HERO_MEDIA: {
  /** Optional GLB path for the full-bleed 3D hero (falls back to sculpted 3D botanical bloom). */
  modelSrc?: string;
  imageSrc?: string;
  imageAlt: string;
} = {
  modelSrc: undefined,
  imageSrc: undefined,
  imageAlt: 'PerennialHaven 3D botanical blossom',
};

export const CATEGORY_LIST: CategoryInfo[] = [
  {
    id: 'bouquet',
    label: 'Bouquet',
    summary: 'Fresh flower bouquets mixing local and premium blooms, with shade by request.',
    coverSrc: '/images/products/bloom.webp',
    coverAlt: 'PerennialHaven Bloom fresh flower bouquet in sage wrapping',
    coverFit: 'contain',
  },
  {
    id: 'single',
    label: 'Single',
    summary: 'Compact wrapped stems suited for simple gestures.',
    coverSrc: '/images/products/petite.webp',
    coverAlt: 'PerennialHaven Petite wrapped stem arrangement',
    coverFit: 'contain',
  },
  {
    id: 'gift',
    label: 'Gift',
    summary: 'Made to order customization arrangements tailored through store discussion.',
    coverSrc: '/images/products/bag-o-joy.webp',
    coverAlt: 'PerennialHaven Bag O’ Joy floral gift arrangement',
    coverFit: 'cover',
  },
];

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  bouquet: 'Bouquet',
  single: 'Single',
  gift: 'Gift',
};

/**
 * Official catalogue data & images sourced from docs/CONTENT_AND_CATALOG.md and
 * docs/Perennial-Haven-Product-Catalogue.pdf. Items built from gallery photos have no
 * official price, so they read "Price on request".
 */
export const PRODUCTS: Product[] = [
  {
    id: 'bouquet-whisper',
    slug: 'whisper',
    name: 'Whisper',
    category: 'bouquet',
    description: 'Small size fresh flower bouquet. Mix flower (local & premium flower), shade by request.',
    size: '±35 × 35 cm',
    priceLabel: 'Rp150.000',
    images: [
      { src: '/images/products/whisper.webp', alt: 'Whisper small fresh flower bouquet in deep burgundy wrapping', fit: 'contain' },
    ],
    modelSrc: '/models/whisper.glb',
    heightCm: 35,
  },
  {
    id: 'bouquet-bloom',
    slug: 'bloom',
    name: 'Bloom',
    category: 'bouquet',
    description: 'Medium size fresh flower bouquet. Mix flower (local & premium flower), shade by request.',
    size: '±45 × 45 cm',
    priceLabel: 'Rp250.000',
    images: [
      { src: '/images/products/bloom.webp', alt: 'Bloom medium fresh flower bouquet in soft green wrapping', fit: 'contain' },
    ],
    modelSrc: '/models/bloom.glb',
    heightCm: 45,
  },
  {
    id: 'bouquet-blossom',
    slug: 'blossom',
    name: 'Blossom',
    category: 'bouquet',
    description: 'Big size fresh flower bouquet. Mix flower (local & premium flower), shade by request.',
    size: '±60 × 60 cm',
    priceLabel: 'Rp350.000',
    images: [
      { src: '/images/products/blossom.webp', alt: 'Blossom large fresh flower bouquet with pink and white blooms', fit: 'contain' },
    ],
    modelSrc: '/models/blossom.glb',
    heightCm: 60,
  },
  {
    id: 'bouquet-custom-size',
    slug: 'custom-size',
    name: 'Custom Size',
    category: 'bouquet',
    description: 'More than big size fresh flower bouquet. Mix flower (local & premium flower), shade & size by request.',
    size: 'By request',
    priceLabel: 'Mulai dari Rp400.000',
    images: [
      { src: '/images/products/custom-size.webp', alt: 'Custom Size extra large fresh flower bouquet in cream wrapping', fit: 'contain' },
    ],
    modelSrc: '/models/custom-size.glb',
    heightCm: 50,
  },
  {
    id: 'bouquet-korean-style',
    slug: 'korean-style',
    name: 'Korean Style',
    category: 'bouquet',
    description: 'Korean style tall wrapped white and yellow chrysanthemum bouquet.',
    priceLabel: 'Price on request',
    images: [
      { src: '/images/gallery/korean-style.webp', alt: 'Korean style tall wrapped white and yellow chrysanthemum bouquet', fit: 'contain' },
    ],
  },
  {
    id: 'bouquet-bridal-bouquet',
    slug: 'bridal-bouquet',
    name: 'Bridal Bouquet',
    category: 'bouquet',
    description: 'Bridal bouquet of red roses framed with baby breath and sheer ribbon.',
    priceLabel: 'Price on request',
    images: [
      { src: '/images/gallery/bridal-bouquet.webp', alt: 'Bridal bouquet of red roses framed with baby breath and sheer ribbon', fit: 'contain' },
    ],
  },
  {
    id: 'single-petite',
    slug: 'petite',
    name: 'Petite',
    category: 'single',
    description: 'Mix 1 vocal flower & 2 fillers, wrapped beautifully.',
    priceLabel: 'Rp60.000',
    images: [
      { src: '/images/products/petite.webp', alt: 'Petite arrangement with peach rose and fillers in white wrapping', fit: 'contain' },
    ],
    modelSrc: '/models/petite.glb',
    heightCm: 30,
  },
  {
    id: 'single-single',
    slug: 'single',
    name: 'Single',
    category: 'single',
    description: 'Single premium rose in transparent wrapping with ribbon.',
    priceLabel: 'Rp15.000',
    images: [
      { src: '/images/products/single.webp', alt: 'Single pink premium rose in transparent wrapping with pink ribbon', fit: 'contain' },
    ],
    modelSrc: '/models/single.glb',
    heightCm: 25,
  },
  {
    id: 'gift-bag-o-joy',
    slug: 'bag-o-joy',
    name: 'Bag O’ Joy',
    category: 'gift',
    description: 'Made to order customization. Discuss your preference with us.',
    priceLabel: 'Mulai dari Rp100.000',
    images: [
      { src: '/images/products/bag-o-joy.webp', alt: 'Bag O’ Joy floral arrangement inside a white gift bag', fit: 'cover' },
    ],
  },
  {
    id: 'gift-bloombox',
    slug: 'bloombox',
    name: 'Bloombox',
    category: 'gift',
    description: 'Made to order customization. Discuss your preference with us.',
    priceLabel: 'Mulai dari Rp150.000',
    images: [
      { src: '/images/products/bloombox.webp', alt: 'Bloombox pastel rose and floral arrangement in a green cylinder box', fit: 'cover' },
    ],
  },
  {
    id: 'gift-flower-hampers',
    slug: 'flower-hampers',
    name: 'Flower Hampers',
    category: 'gift',
    description: 'Made to order customization. Discuss your preference with us.',
    priceLabel: 'Mulai dari Rp150.000',
    images: [
      { src: '/images/products/flower-hampers.webp', alt: 'Flower Hampers red floral and seasonal gift hamper', fit: 'cover' },
    ],
  },
  {
    id: 'gift-cup-and-flower',
    slug: 'cup-and-flower',
    name: 'Cup & Flower',
    category: 'gift',
    description: 'Made to order customization. Discuss your preference with us.',
    priceLabel: 'Mulai dari Rp75.000',
    images: [
      { src: '/images/products/cup-and-flower.webp', alt: 'Cup & Flower pink tumbler and fresh bloom gift set', fit: 'cover' },
      { src: '/images/gallery/cup-and-flower.webp', alt: 'Pink cup and fresh white chrysanthemum flower gift sets', fit: 'cover' },
    ],
  },
  {
    id: 'gift-flower-basket',
    slug: 'flower-basket',
    name: 'Flower Basket',
    category: 'gift',
    description: 'Woven flower basket arranged with peach, yellow, and white blooms.',
    priceLabel: 'Price on request',
    images: [
      { src: '/images/gallery/flower-basket.webp', alt: 'Woven flower basket arranged with peach, yellow, and white blooms', fit: 'contain' },
    ],
  },
  {
    id: 'gift-table-flower-arrangement',
    slug: 'table-flower-arrangement',
    name: 'Table Flower Arrangement',
    category: 'gift',
    description: 'Table flower arrangement with red roses, berries, pine greenery, and taper candle.',
    priceLabel: 'Price on request',
    images: [
      { src: '/images/gallery/table-flower-arrangement.webp', alt: 'Table flower arrangement with red roses, berries, pine greenery, and taper candle', fit: 'contain' },
    ],
  },
  {
    id: 'gift-hampers-flower-basket',
    slug: 'hampers-flower-basket',
    name: 'Hampers Flower Basket',
    category: 'gift',
    description: 'Hampers flower basket combining purple tulips, pink rose, and bath gift items.',
    priceLabel: 'Price on request',
    images: [
      { src: '/images/gallery/hampers-flower-basket.webp', alt: 'Hampers flower basket combining purple tulips, pink rose, and bath gift items', fit: 'contain' },
    ],
  },
  {
    id: 'gift-flower-lei',
    slug: 'flower-lei',
    name: 'Flower Lei',
    category: 'gift',
    description: 'Traditional red rose and white jasmine flower lei garland.',
    priceLabel: 'Price on request',
    images: [
      { src: '/images/gallery/flower-lei.webp', alt: 'Traditional red rose and white jasmine flower lei garland', fit: 'contain' },
    ],
  },
];

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((product) => product.slug === slug);
}

export function getProductsByCategory(category: ProductCategory | 'all'): Product[] {
  if (category === 'all') {
    return PRODUCTS;
  }
  return PRODUCTS.filter((product) => product.category === category);
}

export function getProductsWithModels(): Product[] {
  return PRODUCTS.filter((product) => Boolean(product.modelSrc));
}
