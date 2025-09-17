const express = require("express");
const router = express.Router();
const {
  createReturnRefund,
  getAllReturnRefunds,
  getReturnRefundById,
  updateReturnRefund,
  deleteReturnRefund,
} = require("../controllers/returnRefundController");
const { verifyAdmin } = require("../middleware/authmiddleware");

router.post("/return-exchange", createReturnRefund);

// get all return/refund requests
router.get("/return-exchange", verifyAdmin, getAllReturnRefunds);
// update return/refund request
router.put("/return-exchange/:id", verifyAdmin, updateReturnRefund);
// delete return/refund request
router.delete("/return-exchange/:id", verifyAdmin, deleteReturnRefund);
// get return/refund request by id
router.get("/return-exchange/:id", verifyAdmin, getReturnRefundById);

module.exports = router;
