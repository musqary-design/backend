module.exports = function generateOrderOutForDeliveryEmail(name, products) {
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
        <h2 style="color: #333; text-align: center;">Your Order Is Out for Delivery!</h2>
        <p style="color: #555; text-align: center;">Hello ${name},</p>
        <p style="color: #555; text-align: center;">Exciting news! Your package is on its way and will reach you soon. Below are the details of your order:</p>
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
        <p style="color: #555; text-align: center;">Please ensure someone is available to receive the package. If you are unavailable, kindly inform the delivery person to reschedule the delivery.</p>
        <p style="color: #555; text-align: center;">If you have any queries, feel free to message us at <strong>8527877846</strong>.</p>
        <p style="color: #555; text-align: center;">Thank you for shopping with Drip Studios!</p>
        <div style="text-align: center; margin-top: 20px; font-size: 12px; color: #999;">
          <p>&copy; 2024 Drip Studios. All rights reserved.</p>
          <p>
            <a href="${process.env.FRONTEND_URL}/contact-us" style="color: #007bff; text-decoration: none;">Support</a> |
            <a href="${process.env.FRONTEND_URL}/terms-and-conditions" style="color: #007bff; text-decoration: none;">Terms & Conditions</a>
          </p>
        </div>
    </div>
  `;
};