const encodeImageURL = (url) => encodeURIComponent(url);

module.exports = function generateOrderPlacedEmail({
  orderId,
  products,
  totalAmount,
  paymentStatus,
  paymentMethod,
}) {
  const productList = products
    .map(
      (product) => `
      <tr>
        <td style="padding: 10px; border: 1px solid #ddd;">
          <img src="${product.image}" alt="${product.name}" style="width: 50px; height: 50px; border-radius: 5px;" />
        </td>
        <td style="padding: 10px; border: 1px solid #ddd;">${product.name}</td>
        <td style="padding: 10px; border: 1px solid #ddd;">${product.size}</td>
        <td style="padding: 10px; border: 1px solid #ddd;">${product.quantity}</td>
        <td style="padding: 10px; border: 1px solid #ddd;">₹${product.price}</td>
      </tr>
    `
    )
    .join("");

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="font-size: 24px; color: #333;">DRIP STUDIOS</h1>
        </div>
        <h2 style="color: #333; text-align: center;">Thank You for Your Order!</h2>
        <p style="color: #555; text-align: center;">Your order has been placed successfully. Below are the details of your order:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <thead>
            <tr>
              <th style="padding: 10px; border: 1px solid #ddd; background-color: #f9f9f9;"></th>
              <th style="padding: 10px; border: 1px solid #ddd; background-color: #f9f9f9;">Product</th>
              <th style="padding: 10px; border: 1px solid #ddd; background-color: #f9f9f9;">Size</th>
              <th style="padding: 10px; border: 1px solid #ddd; background-color: #f9f9f9;">Quantity</th>
              <th style="padding: 10px; border: 1px solid #ddd; background-color: #f9f9f9;">Price</th>
            </tr>
          </thead>
          <tbody>
            ${productList}
          </tbody>
        </table>
        <p style="color: #555; text-align: center;">Order ID: <strong>${orderId}</strong></p>
        <p style="color: #555; text-align: center;">Total Amount: <strong>₹${totalAmount}</strong></p>
        <p style="color: #555; text-align: center;">Payment Status: <strong>${paymentStatus}</strong></p>
        <p style="color: #555; text-align: center;">Payment Method: <strong>${paymentMethod}</strong></p>
        <p style="color: #555; text-align: center;">We hope you enjoy your purchase! You can continue shopping or log in to your account using the links below:</p>
        <div style="text-align: center; margin: 20px 0;">
          <a href="${process.env.FRONTEND_URL}" style="display: inline-block; padding: 10px 20px; background-color: #000; color: #fff; text-decoration: none; border-radius: 5px; margin-right: 10px;">Shop More</a>
          <a href="${process.env.FRONTEND_URL}/login" style="display: inline-block; padding: 10px 20px; background-color: #000; color: #fff; text-decoration: none; border-radius: 5px;">Login</a>
        </div>
        <p style="color: #555; text-align: center;">Thank you for shopping with Drip Studios!</p>
        <div style="text-align: center; margin-top: 20px; font-size: 12px; color: #999;">
          <p>&copy; 2024 Drip Studios. All rights reserved.</p>
        </div>
    </div>
  `;
};