import { MongoClient, ObjectId } from "mongodb";
import dotenv from "dotenv";

dotenv.config();

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/ecommerceDB";
export const dbName = process.env.DB_NAME || "ecommerceDB";

let client;
let database;

export async function getDb() {
  if (database) return database;

  client = new MongoClient(uri);
  await client.connect();
  database = client.db(dbName);
  await ensureIndexes(database);
  return database;
}

async function ensureIndexes(db) {
  await Promise.all([
    db.collection("products").createIndex({ category: 1 }),
    db.collection("products").createIndex({ name: "text", brand: "text", category: "text" }),
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("orders").createIndex({ userId: 1, createdAt: -1 }),
    db.collection("orders").createIndex({ "items.productId": 1 })
  ]);
}

export function toObjectId(id) {
  if (!ObjectId.isValid(id)) {
    const error = new Error("Invalid MongoDB ObjectId");
    error.status = 400;
    throw error;
  }
  return new ObjectId(id);
}

export async function closeDb() {
  if (client) {
    await client.close();
    client = undefined;
    database = undefined;
  }
}
