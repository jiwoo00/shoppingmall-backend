const orderController = {};
const { model } = require("mongoose");
const Order = require("../model/Order");
const randomStringGenerator = require("../utils/randomStringGenerator");

const PAGE_SIZE = 8;

orderController.createOrder = async (req, res) => {
  try {
    const { userId } = req;
    const { totalPrice, shipTo, contact, orderList } = req.body;
    const insufficientStockItems =
      await productController.checkItemListStock(orderList);

    const errorMessage = insufficientStockItems
      .map((item) =>
        typeof item.message === "string"
          ? item.message
          : JSON.stringify(item.message),
      )
      .filter(Boolean)
      .join("\n");
    if (errorMessage) {
      throw new Error(errorMessage);
    }

    const newOrder = new Order({
      userId,
      totalPrice,
      shipTo,
      contact,
      items: orderList,
      orderNum: randomStringGenerator(),
    });
    await newOrder.save();
    res.status(200).json({ status: "success", orderNum: newOrder.orderNum });
  } catch (error) {
    res.status(400).json({ status: "fail", error: error.message });
  }
};

orderController.getOrder = async (req, res) => {
  try {
    const userId = req.userId;
    const orderList = await Order.find({ userId }).populate({
      path: "items",
      populate: { path: "productId", model: "Product" },
    });
    res.status(200).json({ status: "success", data: orderList });
  } catch (error) {
    res.status(400).json({ status: "fail", error: error.message });
  }
};
orderController.getOrderList = async (req, res) => {
  try {
    const { ordernum, page } = req.query;
    let cond = {};
    if (ordernum) {
      cond = {
        orderNum: {
          $regex: ordernum,
          $options: "i",
        },
      };
    }
    const orderList = await Order.find(cond)
      .populate({
        path: "items",
        populate: { path: "productId", model: "Product" },
      })
      .populate({ path: "userId", model: "User" })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE);
    const totalItemNum = await Order.countDocuments(cond);
    const totalPageNum = Math.ceil(totalItemNum / PAGE_SIZE);
    res.status(200).json({ status: "success", data: orderList, totalPageNum });
  } catch (error) {
    res.status(400).json({ status: "fail", error: error.message });
  }
};

orderController.updateOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const updatedOrder = await Order.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true },
    );
    if (!updatedOrder) {
      return res
        .status(400)
        .json({ status: "fail", error: "주문을 찾을 수 없습니다" });
    }
    res.status(200).json({ status: "success", data: updatedOrder });
  } catch (error) {
    res.status(400).json({ status: "fail", error: error.message });
  }
};
module.exports = orderController;
