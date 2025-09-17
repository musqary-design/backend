const mongoose = require('mongoose');

const purchaseHistorySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [
    {
      product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
      quantity: { type: Number, required: true },
      price: { type: Number, required: true }
    }
  ],
  totalAmount: { type: Number, required: true },
  purchasedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('PurchaseHistory', purchaseHistorySchema);
