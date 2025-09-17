const Product = require("../models/product"); // Adjust the path as necessary

const getOgProduct = async (req, res) => {
  const productId = req.params.id;

  try {
    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).send("Product not found");
    }

    const image = product.images?.[0] || ""; // first image
    const name = product.name;
    const description = product.shortDescription || product.description || "";

    const redirectUrl = `https://dripdrip.in/product-details/${name}/${productId}`;

    res.send(`
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta property="og:title" content="${name}" />
          <meta property="og:description" content="${description}" />
          <meta property="og:image" content="${image}" />
          <meta property="og:type" content="website" />
          <meta property="og:url" content="${redirectUrl}" />
          <meta name="twitter:card" content="summary_large_image" />
          <title>${name}</title>
        </head>
        <body>
          <p>Redirecting to product page...</p>
          <script>
            window.location.href = "${redirectUrl}";
          </script>
        </body>
      </html>
    `);
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
};

module.exports = { getOgProduct };