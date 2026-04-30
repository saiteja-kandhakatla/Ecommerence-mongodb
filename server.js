import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { getDb, toObjectId } from "./db.js";
import { ensureMinimumProducts, seedDatabase } from "./seed.js";

const app = express();
const port = Number(process.env.PORT || 3000);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

function productFromBody(body) {
  const price = Number(body.price);
  const stock = Number(body.stock);

  if (!body.name?.trim() || !body.category?.trim() || Number.isNaN(price) || Number.isNaN(stock)) {
    const error = new Error("Product requires name, category, numeric price, and numeric stock");
    error.status = 400;
    throw error;
  }

  return {
    name: body.name.trim(),
    brand: body.brand?.trim() || "Generic",
    category: body.category.trim().toLowerCase(),
    price,
    stock,
    attributes: body.attributes && typeof body.attributes === "object" && !Array.isArray(body.attributes)
      ? body.attributes
      : {},
    warrantyMonths: body.warrantyMonths === "" || body.warrantyMonths === undefined
      ? null
      : Number(body.warrantyMonths),
    reviews: Array.isArray(body.reviews) ? body.reviews : []
  };
}

app.get("/api/health", async (_req, res, next) => {
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    res.json({ ok: true, database: db.databaseName });
  } catch (error) {
    next(error);
  }
});

app.post("/api/seed", async (_req, res, next) => {
  try {
    const result = await seedDatabase();
    res.json({ message: "Database seeded", ...result });
  } catch (error) {
    next(error);
  }
});

app.get("/api/products", async (req, res, next) => {
  try {
    const db = await getDb();
    const {
      search = "",
      category = "",
      sort = "createdAt",
      direction = "desc",
      limit = "20",
      missingWarranty = "false"
    } = req.query;

    const query = {};
    if (category) query.category = category;
    if (search) query.$text = { $search: search };
    if (missingWarranty === "true") {
      query.$or = [{ warrantyMonths: null }, { warrantyMonths: { $exists: false } }];
    }

    const allowedSorts = new Set(["createdAt", "price", "stock", "name", "category"]);
    const sortField = allowedSorts.has(sort) ? sort : "createdAt";
    const sortDirection = direction === "asc" ? 1 : -1;
    const pageLimit = Math.min(Math.max(Number(limit) || 20, 1), 50);
    const sortSpec = sortField === "createdAt"
      ? { createdAt: sortDirection, _id: sortDirection }
      : { [sortField]: sortDirection, createdAt: -1, _id: -1 };

    const [products, count] = await Promise.all([
      db.collection("products")
        .find(query)
        .sort(sortSpec)
        .limit(pageLimit)
        .toArray(),
      db.collection("products").countDocuments(query)
    ]);

    res.json({ products, count, limit: pageLimit });
  } catch (error) {
    next(error);
  }
});

app.get("/api/categories", async (_req, res, next) => {
  try {
    const db = await getDb();
    const categories = await db.collection("products").distinct("category");
    res.json(categories.sort());
  } catch (error) {
    next(error);
  }
});

app.get("/api/products/:id", async (req, res, next) => {
  try {
    const db = await getDb();
    const product = await db.collection("products").findOne({ _id: toObjectId(req.params.id) });
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (error) {
    next(error);
  }
});

app.post("/api/products", async (req, res, next) => {
  try {
    const db = await getDb();
    const now = new Date();
    const product = {
      ...productFromBody(req.body),
      createdAt: now,
      updatedAt: now
    };

    const result = await db.collection("products").insertOne(product);
    res.status(201).json({ ...product, _id: result.insertedId });
  } catch (error) {
    next(error);
  }
});

app.put("/api/products/:id", async (req, res, next) => {
  try {
    const db = await getDb();
    const update = {
      ...productFromBody(req.body),
      updatedAt: new Date()
    };

    const result = await db.collection("products").findOneAndUpdate(
      { _id: toObjectId(req.params.id) },
      { $set: update },
      { returnDocument: "after" }
    );

    if (!result) return res.status(404).json({ message: "Product not found" });
    res.json(result);
  } catch (error) {
    next(error);
  }
});

app.delete("/api/products/:id", async (req, res, next) => {
  try {
    const db = await getDb();
    const result = await db.collection("products").deleteOne({ _id: toObjectId(req.params.id) });
    if (!result.deletedCount) return res.status(404).json({ message: "Product not found" });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.post("/api/products/:id/reviews", async (req, res, next) => {
  try {
    const rating = Number(req.body.rating);
    if (!req.body.userName?.trim() || Number.isNaN(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Review requires userName and rating from 1 to 5" });
    }

    const review = {
      userName: req.body.userName.trim(),
      rating,
      comment: req.body.comment?.trim() || "",
      createdAt: new Date()
    };

    const db = await getDb();
    const product = await db.collection("products").findOneAndUpdate(
      { _id: toObjectId(req.params.id) },
      { $push: { reviews: review }, $set: { updatedAt: new Date() } },
      { returnDocument: "after" }
    );

    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (error) {
    next(error);
  }
});

app.get("/api/users", async (_req, res, next) => {
  try {
    const db = await getDb();
    const users = await db.collection("users").find({}).sort({ name: 1 }).toArray();
    res.json(users);
  } catch (error) {
    next(error);
  }
});

app.get("/api/orders", async (_req, res, next) => {
  try {
    const db = await getDb();
    const orders = await db.collection("orders").find({}).sort({ createdAt: -1 }).toArray();
    res.json(orders);
  } catch (error) {
    next(error);
  }
});

app.post("/api/orders", async (req, res, next) => {
  try {
    const productId = toObjectId(req.body.productId);
    const quantity = Number(req.body.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ message: "Quantity must be a whole number greater than 0" });
    }

    const db = await getDb();
    const product = await db.collection("products").findOne({ _id: productId });
    if (!product) return res.status(404).json({ message: "Product not found" });
    if (product.stock < quantity) {
      return res.status(400).json({ message: `Only ${product.stock} units available in stock` });
    }

    const user = await db.collection("users").findOne({}, { sort: { createdAt: 1 } });
    const now = new Date();
    const order = {
      userId: user?._id || null,
      status: "delivered",
      items: [
        {
          productId: product._id,
          name: product.name,
          quantity,
          price: product.price
        }
      ],
      totalAmount: product.price * quantity,
      createdAt: now
    };

    const orderResult = await db.collection("orders").insertOne(order);
    const updatedProduct = await db.collection("products").findOneAndUpdate(
      { _id: product._id },
      { $inc: { stock: -quantity }, $set: { updatedAt: now } },
      { returnDocument: "after" }
    );

    res.status(201).json({
      ...order,
      _id: orderResult.insertedId,
      product: updatedProduct
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/stats", async (_req, res, next) => {
  try {
    const db = await getDb();
    const [counts, salesByCategory, topProducts, missingAttributeProducts] = await Promise.all([
      Promise.all(["products", "users", "orders"].map(async (collection) => ({
        collection,
        count: await db.collection(collection).countDocuments()
      }))),
      db.collection("orders").aggregate([
        { $unwind: "$items" },
        {
          $lookup: {
            from: "products",
            localField: "items.productId",
            foreignField: "_id",
            as: "product"
          }
        },
        { $unwind: "$product" },
        {
          $group: {
            _id: "$product.category",
            totalSales: { $sum: { $multiply: ["$items.quantity", "$items.price"] } },
            unitsSold: { $sum: "$items.quantity" }
          }
        },
        { $sort: { totalSales: -1 } }
      ]).toArray(),
      db.collection("orders").aggregate([
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.productId",
            name: { $first: "$items.name" },
            totalSales: { $sum: { $multiply: ["$items.quantity", "$items.price"] } },
            unitsSold: { $sum: "$items.quantity" }
          }
        },
        { $sort: { totalSales: -1 } },
        { $limit: 5 }
      ]).toArray(),
      db.collection("products")
        .find({ $or: [{ warrantyMonths: null }, { warrantyMonths: { $exists: false } }] })
        .project({ name: 1, category: 1, warrantyMonths: 1 })
        .sort({ name: 1 })
        .toArray()
    ]);

    res.json({
      counts: Object.fromEntries(counts.map((item) => [item.collection, item.count])),
      salesByCategory,
      topProducts,
      missingAttributeProducts
    });
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(error.status || 500).json({
    message: error.message || "Server error"
  });
});

app.listen(port, async () => {
  console.log(`Smart E-Commerce Product Catalog running at http://localhost:${port}`);
  try {
    const result = await ensureMinimumProducts(10);
    if (result.inserted > 0) {
      console.log(`Auto-loaded ${result.inserted} dummy products because the catalog had fewer than 10 products.`);
    }
  } catch (error) {
    console.error("Could not auto-load dummy products:", error.message);
  }
});
