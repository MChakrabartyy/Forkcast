const { validBarcode } = require('../src/barcode.cjs');

const productOrigin = 'https://world.openfoodfacts.org';
const priceOrigin = 'https://prices.openfoodfacts.org';
const userAgent = 'Rusk/1.1 (https://rusk-kitchen.vercel.app/)';
const fields = 'code,product_name,product_name_en,brands,quantity,image_front_small_url,selected_images';

function send(response, status, body, cacheControl = 'no-store') {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': cacheControl,
  });
  response.end(JSON.stringify(body));
}

function clean(value, limit) {
  return typeof value === 'string' ? value.trim().slice(0, limit) : '';
}

function productImage(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'images.openfoodfacts.org' ? url.href : null;
  } catch {
    return null;
  }
}

function remoteGet(url) {
  return fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': userAgent },
    signal: AbortSignal.timeout(4500),
    redirect: 'error',
  });
}

async function observedPrice(code) {
  try {
    const url = new URL('/api/v1/prices', priceOrigin);
    url.search = new URLSearchParams({ product_code: code, currency: 'USD', order_by: '-date', size: '3' });
    const response = await remoteGet(url);
    if (!response.ok) return { observation: null, priceStatus: 'unavailable' };
    const { items } = await response.json();
    const item = Array.isArray(items) && items.find(record => record.product_code === code && record.currency === 'USD' &&
      record.price !== null && record.price !== '' && Number.isFinite(Number(record.price)) && Number(record.price) >= 0 &&
      /^\d{4}-\d{2}-\d{2}$/.test(record.date));
    if (!item) return { observation: null, priceStatus: 'none' };
    return {
      observation: { cents: Math.round(Number(item.price) * 100), date: item.date },
      priceStatus: 'found',
    };
  } catch {
    return { observation: null, priceStatus: 'unavailable' };
  }
}

module.exports = async function product(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return send(response, 405, { error: 'Use GET to look up a product.' });
  }
  const code = new URL(request.url, 'https://forkcast-kitchen.vercel.app').searchParams.get('code');
  if (!validBarcode(code)) return send(response, 400, { error: 'Check the digits under the UPC or EAN barcode and try again.' });

  try {
    const url = new URL(`/api/v2/product/${code}`, productOrigin);
    url.searchParams.set('fields', fields);
    const source = await remoteGet(url);
    if (source.status === 404) return send(response, 404, { error: 'This barcode is not listed in Open Food Facts.' }, 'public, max-age=60, s-maxage=300');
    if (!source.ok) return send(response, 503, { error: 'The product catalog is temporarily unavailable. Try again shortly.' });
    const { product: item } = await source.json();
    const name = clean(item?.product_name_en, 120) || clean(item?.product_name, 120);
    if (!name) return send(response, 404, { error: 'Open Food Facts has no product name for this barcode.' }, 'public, max-age=60, s-maxage=300');

    const catalogCode = validBarcode(item.code) ? item.code : code;
    const pricing = await observedPrice(catalogCode);
    const image = productImage(item.image_front_small_url) ??
      productImage(item.selected_images?.front?.small?.en);
    return send(response, 200, {
      code: catalogCode,
      name,
      brand: clean(item.brands, 120),
      quantity: clean(item.quantity, 60),
      image,
      ...pricing,
    }, 'public, max-age=300, s-maxage=3600, stale-while-revalidate=3600');
  } catch {
    return send(response, 503, { error: 'Product lookup is taking longer than expected. Try again shortly.' });
  }
};
