import type { Product } from '../data/products';

const STARTING_PRICE = /^mulai dari\s+/i;

/** Ready-to-paste order message for a product, worded to fit how its price is listed. */
export function buildOrderMessage(product: Pick<Product, 'name' | 'size' | 'priceLabel'>): string {
  const size = product.size && /\d/.test(product.size) ? ` (${product.size})` : '';
  const item = `the ${product.name}${size}`;
  const price = product.priceLabel.trim();

  let request: string;
  if (STARTING_PRICE.test(price)) {
    request = `I'd like to order ${item}, priced from ${price.replace(STARTING_PRICE, '')}. Could you tell me the options and the next steps?`;
  } else if (/rp\s*\d/i.test(price)) {
    request = `I'd like to order ${item}, priced at ${price}. Could you let me know the next steps?`;
  } else {
    request = `I'd like to order ${item}. Could you let me know the price and the next steps?`;
  }

  return `Hi PerennialHaven! ${request} Thank you!`;
}

/** Copy text to the clipboard; returns false when the browser refuses. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers or non-secure origins: fall back to a hidden textarea.
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}
