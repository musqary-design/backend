const { create } = require('xmlbuilder2');

function generateProductFeed(products) {
  const feed = {
    rss: {
      '@version': '2.0',
      '@xmlns:g': 'http://base.google.com/ns/1.0',
      channel: {
        title: 'Drip Studios',
        link: 'https://dripdrip.in',
        description: 'Premium quality oversized t-shirts and streetwear',

        item: products.map(product => ({
          'g:id': product._id,
          'g:title': product.name,
          'g:description': product.shortDescription || product.description,
          'g:link': `https://www.dripdrip.in/product-details/${product._id}?name=${product.name.replace(/\s+/g, '-')}`,
          'g:image_link': product.images[0],
          'g:availability': product.outOfStock ? 'out of stock' : 'in stock',
          'g:price': `${product.discountedPrice || product.originalPrice} INR`,
          'g:brand': 'Drip Studios',
          'g:condition': 'new',
          'g:google_product_category': 'Apparel & Accessories > Clothing > Shirts & Tops',
          'g:gender': product.gender || 'Unisex',
          'g:custom_label_0': product.sku
        }))
      }
    }
  };

  const xml = create(feed).end({ prettyPrint: true });
  return xml;
}

module.exports = generateProductFeed;