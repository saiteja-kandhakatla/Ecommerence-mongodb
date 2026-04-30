import { ObjectId } from "mongodb";
import { closeDb, getDb } from "./db.js";

function dummyProducts(now = new Date()) {
  return [
    {
      name: "SonicBass Pro",
      brand: "WaveOne",
      category: "headphones",
      price: 4499,
      stock: 25,
      attributes: {
        type: "Wireless",
        battery: "40 hours",
        noiseCancellation: true,
        bluetooth: "5.3",
        color: "Black"
      },
      warrantyMonths: 12,
      reviews: [],
      createdAt: now,
      updatedAt: now
    },
    {
      name: "Campus Cotton Tee",
      brand: "UrbanThread",
      category: "clothing",
      price: 799,
      stock: 80,
      attributes: {
        sizes: ["S", "M", "L", "XL"],
        material: "100% cotton",
        fit: "Regular",
        color: "White"
      },
      warrantyMonths: null,
      reviews: [],
      createdAt: now,
      updatedAt: now
    },
    {
      name: "HydraSteel Bottle",
      brand: "AquaMate",
      category: "bottle",
      price: 999,
      stock: 64,
      attributes: {
        capacity: "1 L",
        material: "Stainless steel",
        insulated: true,
        color: "Silver"
      },
      warrantyMonths: 6,
      reviews: [],
      createdAt: now,
      updatedAt: now
    },
    {
      name: "FocusDesk Lamp",
      brand: "Glowify",
      category: "lamp",
      price: 1599,
      stock: 32,
      attributes: {
        brightnessLevels: 5,
        power: "USB-C",
        colorTemperature: "3000K-6500K",
        foldable: true
      },
      warrantyMonths: 12,
      reviews: [],
      createdAt: now,
      updatedAt: now
    },
    {
      name: "SwiftClick Mouse",
      brand: "KeyLab",
      category: "mouse",
      price: 1299,
      stock: 45,
      attributes: {
        dpi: [800, 1600, 3200, 6400],
        connection: "Wireless",
        buttons: 6,
        color: "Graphite"
      },
      warrantyMonths: 12,
      reviews: [],
      createdAt: now,
      updatedAt: now
    }
  ];
}

export async function ensureMinimumProducts(minimum = 10) {
  const db = await getDb();
  const count = await db.collection("products").countDocuments();
  if (count >= minimum) {
    return { inserted: 0, count };
  }

  const needed = minimum - count;
  const existingNames = await db.collection("products").distinct("name");
  const existingNameSet = new Set(existingNames);
  const productsToInsert = dummyProducts()
    .filter((product) => !existingNameSet.has(product.name))
    .slice(0, needed);

  if (!productsToInsert.length) {
    return { inserted: 0, count };
  }

  const result = await db.collection("products").insertMany(productsToInsert);
  return {
    inserted: result.insertedCount,
    count: count + result.insertedCount
  };
}

export async function seedDatabase() {
  const db = await getDb();
  await Promise.all([
    db.collection("products").deleteMany({}),
    db.collection("users").deleteMany({}),
    db.collection("orders").deleteMany({})
  ]);

  const now = new Date();
  const productIds = {
    phone: new ObjectId(),
    shoes: new ObjectId(),
    laptop: new ObjectId(),
    watch: new ObjectId(),
    book: new ObjectId(),
    bag: new ObjectId()
  };

  const userIds = {
    ananya: new ObjectId(),
    rahul: new ObjectId(),
    meera: new ObjectId()
  };

  const products = [
    {
      _id: productIds.phone,
      name: "Nova X5 5G",
      brand: "Orbit",
      category: "phone",
      price: 24999,
      stock: 36,
      attributes: {
        ram: "8 GB",
        storage: "128 GB",
        battery: "5000 mAh",
        camera: "64 MP",
        color: "Midnight Blue"
      },
      warrantyMonths: 12,
      reviews: [
        { userName: "Ananya", rating: 5, comment: "Fast phone and strong battery.", createdAt: now },
        { userName: "Rahul", rating: 4, comment: "Display is excellent for the price.", createdAt: now }
      ],
      createdAt: now,
      updatedAt: now
    },
    {
      _id: productIds.shoes,
      name: "AeroRun Street",
      brand: "Stride",
      category: "shoes",
      price: 3299,
      stock: 58,
      attributes: {
        size: [7, 8, 9, 10],
        material: "Mesh knit",
        sole: "EVA foam",
        color: "Grey"
      },
      warrantyMonths: null,
      reviews: [
        { userName: "Meera", rating: 4, comment: "Lightweight and comfortable.", createdAt: now }
      ],
      createdAt: now,
      updatedAt: now
    },
    {
      _id: productIds.laptop,
      name: "PixelBook Air 14",
      brand: "Volt",
      category: "laptop",
      price: 71990,
      stock: 14,
      attributes: {
        processor: "Intel i5",
        ram: "16 GB",
        storage: "512 GB SSD",
        screen: "14 inch",
        weight: "1.28 kg"
      },
      warrantyMonths: 24,
      reviews: [],
      createdAt: now,
      updatedAt: now
    },
    {
      _id: productIds.watch,
      name: "PulseFit Neo",
      brand: "Orbit",
      category: "smartwatch",
      price: 5499,
      stock: 41,
      attributes: {
        battery: "10 days",
        sensors: ["heart rate", "SpO2", "sleep"],
        strap: "Silicone"
      },
      reviews: [
        { userName: "Rahul", rating: 5, comment: "Great health tracking.", createdAt: now }
      ],
      createdAt: now,
      updatedAt: now
    },
    {
      _id: productIds.book,
      name: "Database Systems Made Simple",
      brand: "Campus Press",
      category: "book",
      price: 699,
      stock: 120,
      attributes: {
        author: "R. Sharma",
        pages: 420,
        format: "Paperback"
      },
      warrantyMonths: null,
      reviews: [],
      createdAt: now,
      updatedAt: now
    },
    {
      _id: productIds.bag,
      name: "MetroPack 22L",
      brand: "CarryCo",
      category: "bag",
      price: 2199,
      stock: 27,
      attributes: {
        capacity: "22 L",
        material: "Water-resistant polyester",
        laptopPocket: true
      },
      reviews: [
        { userName: "Ananya", rating: 4, comment: "Useful compartments.", createdAt: now }
      ],
      createdAt: now,
      updatedAt: now
    }
  ].concat(dummyProducts(now));

  const users = [
    {
      _id: userIds.ananya,
      name: "Ananya Rao",
      email: "ananya@example.com",
      phone: "9876543210",
      addresses: [{ city: "Hyderabad", state: "Telangana", pincode: "500081" }],
      createdAt: now
    },
    {
      _id: userIds.rahul,
      name: "Rahul Kumar",
      email: "rahul@example.com",
      phone: null,
      addresses: [{ city: "Bengaluru", state: "Karnataka", pincode: "560001" }],
      createdAt: now
    },
    {
      _id: userIds.meera,
      name: "Meera Iyer",
      email: "meera@example.com",
      addresses: [],
      createdAt: now
    }
  ];

  const orders = [
    {
      _id: new ObjectId(),
      userId: userIds.ananya,
      status: "delivered",
      items: [
        { productId: productIds.phone, name: "Nova X5 5G", quantity: 1, price: 24999 },
        { productId: productIds.bag, name: "MetroPack 22L", quantity: 1, price: 2199 }
      ],
      totalAmount: 27198,
      createdAt: new Date("2026-04-20T10:30:00+05:30")
    },
    {
      _id: new ObjectId(),
      userId: userIds.rahul,
      status: "shipped",
      items: [
        { productId: productIds.watch, name: "PulseFit Neo", quantity: 2, price: 5499 }
      ],
      totalAmount: 10998,
      createdAt: new Date("2026-04-23T16:45:00+05:30")
    },
    {
      _id: new ObjectId(),
      userId: userIds.meera,
      status: "processing",
      items: [
        { productId: productIds.shoes, name: "AeroRun Street", quantity: 1, price: 3299 },
        { productId: productIds.book, name: "Database Systems Made Simple", quantity: 2, price: 699 }
      ],
      totalAmount: 4697,
      createdAt: new Date("2026-04-28T12:00:00+05:30")
    }
  ];

  products.forEach((product, index) => {
    const timestamp = new Date(now.getTime() - (products.length - index - 1) * 60_000);
    product.createdAt = timestamp;
    product.updatedAt = timestamp;
  });

  await db.collection("products").insertMany(products);
  await db.collection("users").insertMany(users);
  await db.collection("orders").insertMany(orders);

  return {
    products: products.length,
    users: users.length,
    orders: orders.length
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase()
    .then((result) => {
      console.log(`Seeded ecommerceDB: ${result.products} products, ${result.users} users, ${result.orders} orders`);
    })
    .finally(closeDb)
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}
