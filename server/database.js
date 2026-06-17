const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const FALLBACK_DB_PATH = path.join(__dirname, 'data', 'fallback_db.json');
const SEED_DATA_PATH = path.join(__dirname, 'data-seed.json');

let useMongoDB = false;

// Schemas
const ReviewSchema = new mongoose.Schema({
  id: String,
  user: String,
  rating: Number,
  comment: String,
  date: String
});

const ProductSchema = new mongoose.Schema({
  id: { type: String, unique: true },
  name: String,
  description: String,
  price: Number,
  category: String,
  image: String,
  rating: Number,
  discount: Number,
  stock: Number,
  reviews: [ReviewSchema]
});

const OrderItemSchema = new mongoose.Schema({
  productId: String,
  name: String,
  quantity: Number,
  price: Number
});

const OrderSchema = new mongoose.Schema({
  id: { type: String, unique: true },
  items: [OrderItemSchema],
  subtotal: Number,
  discountApplied: Number,
  total: Number,
  couponUsed: String,
  customerName: String,
  customerEmail: String,
  shippingAddress: String,
  date: String,
  status: { type: String, default: 'Pending' }
});

const ProductModel = mongoose.model('Product', ProductSchema);
const OrderModel = mongoose.model('Order', OrderSchema);

// Fallback memory state
let fallbackData = {
  products: [],
  orders: []
};

function loadFallbackData() {
  try {
    const dataDir = path.dirname(FALLBACK_DB_PATH);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    if (fs.existsSync(FALLBACK_DB_PATH)) {
      const raw = fs.readFileSync(FALLBACK_DB_PATH, 'utf8');
      fallbackData = JSON.parse(raw);
    } else {
      if (fs.existsSync(SEED_DATA_PATH)) {
        const seedRaw = fs.readFileSync(SEED_DATA_PATH, 'utf8');
        fallbackData.products = JSON.parse(seedRaw);
      } else {
        fallbackData.products = [];
      }
      fallbackData.orders = [];
      saveFallbackData();
    }
  } catch (error) {
    console.error("Error loading fallback database:", error);
  }
}

function saveFallbackData() {
  try {
    fs.writeFileSync(FALLBACK_DB_PATH, JSON.stringify(fallbackData, null, 2), 'utf8');
  } catch (error) {
    console.error("Error saving fallback database:", error);
  }
}

async function connectDB() {
  const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/shopez';
  try {
    console.log(`Attempting to connect to MongoDB at: ${mongoURI}`);
    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 2000
    });
    useMongoDB = true;
    console.log("Connected to MongoDB successfully!");
    
    // Seed MongoDB
    const count = await ProductModel.countDocuments();
    if (count === 0 && fs.existsSync(SEED_DATA_PATH)) {
      console.log("MongoDB is empty, seeding default products...");
      const seedRaw = fs.readFileSync(SEED_DATA_PATH, 'utf8');
      const products = JSON.parse(seedRaw);
      await ProductModel.insertMany(products);
      console.log("MongoDB seeded successfully!");
    }
  } catch (error) {
    console.warn("MongoDB connection failed. Falling back to local JSON file database.");
    console.warn(`Details: ${error.message}`);
    useMongoDB = false;
    loadFallbackData();
  }
}

// Product Database API wrapper
const db = {
  isUsingMongoDB: () => useMongoDB,

  // GET all products
  async getProducts() {
    if (useMongoDB) {
      return await ProductModel.find({});
    } else {
      return fallbackData.products;
    }
  },

  // GET product by custom id
  async getProductById(id) {
    if (useMongoDB) {
      return await ProductModel.findOne({ id });
    } else {
      return fallbackData.products.find(p => p.id === id) || null;
    }
  },

  // CREATE product
  async createProduct(productData) {
    const newId = 'prod_' + Date.now();
    const finalProduct = {
      id: newId,
      name: productData.name,
      description: productData.description || "",
      price: Number(productData.price) || 0,
      category: productData.category || "Electronics",
      image: productData.image || "default",
      rating: 5.0,
      discount: Number(productData.discount) || 0,
      stock: Number(productData.stock) || 0,
      reviews: []
    };

    if (useMongoDB) {
      const created = await ProductModel.create(finalProduct);
      return created;
    } else {
      fallbackData.products.push(finalProduct);
      saveFallbackData();
      return finalProduct;
    }
  },

  // UPDATE product
  async updateProduct(id, productData) {
    if (useMongoDB) {
      return await ProductModel.findOneAndUpdate({ id }, productData, { new: true });
    } else {
      const index = fallbackData.products.findIndex(p => p.id === id);
      if (index === -1) return null;
      
      const updated = {
        ...fallbackData.products[index],
        ...productData,
        // Enforce types
        price: productData.price !== undefined ? Number(productData.price) : fallbackData.products[index].price,
        discount: productData.discount !== undefined ? Number(productData.discount) : fallbackData.products[index].discount,
        stock: productData.stock !== undefined ? Number(productData.stock) : fallbackData.products[index].stock
      };
      
      fallbackData.products[index] = updated;
      saveFallbackData();
      return updated;
    }
  },

  // DELETE product
  async deleteProduct(id) {
    if (useMongoDB) {
      const result = await ProductModel.deleteOne({ id });
      return result.deletedCount > 0;
    } else {
      const initialLength = fallbackData.products.length;
      fallbackData.products = fallbackData.products.filter(p => p.id !== id);
      const deleted = fallbackData.products.length < initialLength;
      if (deleted) {
        saveFallbackData();
      }
      return deleted;
    }
  },

  // ADD review
  async addReview(productId, reviewData) {
    const newReview = {
      id: 'rev_' + Date.now(),
      user: reviewData.user || "Anonymous",
      rating: Number(reviewData.rating) || 5,
      comment: reviewData.comment || "",
      date: new Date().toISOString().split('T')[0]
    };

    if (useMongoDB) {
      const product = await ProductModel.findOne({ id: productId });
      if (!product) return null;
      product.reviews.push(newReview);
      
      // Re-calculate average rating
      const sum = product.reviews.reduce((acc, r) => acc + r.rating, 0);
      product.rating = parseFloat((sum / product.reviews.length).toFixed(1));
      
      await product.save();
      return product;
    } else {
      const index = fallbackData.products.findIndex(p => p.id === productId);
      if (index === -1) return null;
      
      const product = fallbackData.products[index];
      product.reviews.push(newReview);
      
      const sum = product.reviews.reduce((acc, r) => acc + r.rating, 0);
      product.rating = parseFloat((sum / product.reviews.length).toFixed(1));
      
      fallbackData.products[index] = product;
      saveFallbackData();
      return product;
    }
  },

  // CREATE order
  async createOrder(orderData) {
    const orderId = 'ord_' + Date.now();
    const newOrder = {
      id: orderId,
      items: orderData.items || [],
      subtotal: Number(orderData.subtotal) || 0,
      discountApplied: Number(orderData.discountApplied) || 0,
      total: Number(orderData.total) || 0,
      couponUsed: orderData.couponUsed || "",
      customerName: orderData.customerName || "Anonymous",
      customerEmail: orderData.customerEmail || "",
      shippingAddress: orderData.shippingAddress || "",
      date: new Date().toISOString().split('T')[0],
      status: 'Pending'
    };

    // Deduct stock for products
    if (useMongoDB) {
      for (const item of newOrder.items) {
        await ProductModel.findOneAndUpdate(
          { id: item.productId },
          { $inc: { stock: -item.quantity } }
        );
      }
      const created = await OrderModel.create(newOrder);
      return created;
    } else {
      for (const item of newOrder.items) {
        const prod = fallbackData.products.find(p => p.id === item.productId);
        if (prod) {
          prod.stock = Math.max(0, prod.stock - item.quantity);
        }
      }
      fallbackData.orders.push(newOrder);
      saveFallbackData();
      return newOrder;
    }
  },

  // GET orders
  async getOrders() {
    if (useMongoDB) {
      return await OrderModel.find({}).sort({ date: -1 });
    } else {
      // Sort by date desc (or id desc since it uses timestamps)
      return [...fallbackData.orders].reverse();
    }
  },

  // UPDATE order status
  async updateOrderStatus(orderId, status) {
    if (useMongoDB) {
      return await OrderModel.findOneAndUpdate({ id: orderId }, { status }, { new: true });
    } else {
      const index = fallbackData.orders.findIndex(o => o.id === orderId);
      if (index === -1) return null;
      fallbackData.orders[index].status = status;
      saveFallbackData();
      return fallbackData.orders[index];
    }
  },

  // GET dashboard analytics
  async getAnalytics() {
    let productsList = [];
    let ordersList = [];

    if (useMongoDB) {
      productsList = await ProductModel.find({});
      ordersList = await OrderModel.find({});
    } else {
      productsList = fallbackData.products;
      ordersList = fallbackData.orders;
    }

    const totalSales = ordersList.reduce((acc, o) => acc + o.total, 0);
    const totalOrders = ordersList.length;
    const averageOrderValue = totalOrders > 0 ? (totalSales / totalOrders) : 0;
    
    // Calculate stock flags
    const lowStockThreshold = 5;
    const lowStockCount = productsList.filter(p => p.stock <= lowStockThreshold).length;

    // Sales by day
    const salesByDayMap = {};
    ordersList.forEach(o => {
      const dateStr = o.date; // YYYY-MM-DD
      salesByDayMap[dateStr] = (salesByDayMap[dateStr] || 0) + o.total;
    });

    const salesByDay = Object.keys(salesByDayMap).map(date => ({
      date,
      amount: parseFloat(salesByDayMap[date].toFixed(2))
    })).sort((a, b) => a.date.localeCompare(b.date));

    // Top categories distribution
    const categorySalesMap = {};
    ordersList.forEach(o => {
      o.items.forEach(item => {
        // Find category from products
        const prod = productsList.find(p => p.id === item.productId);
        const category = prod ? prod.category : 'Unknown';
        categorySalesMap[category] = (categorySalesMap[category] || 0) + (item.price * item.quantity);
      });
    });

    const categorySales = Object.keys(categorySalesMap).map(category => ({
      category,
      amount: parseFloat(categorySalesMap[category].toFixed(2))
    }));

    return {
      totalSales: parseFloat(totalSales.toFixed(2)),
      totalOrders,
      averageOrderValue: parseFloat(averageOrderValue.toFixed(2)),
      lowStockCount,
      salesByDay,
      categorySales
    };
  }
};

module.exports = {
  connectDB,
  db
};
