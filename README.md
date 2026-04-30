# Smart E-Commerce Product Catalog

MongoDB project using `ecommerceDB` with three collections:

- `products`
- `users`
- `orders`

It covers insert, update, delete, find, arrays, null or missing fields, count, sort, limit, and aggregation for total sales and top products.

## Run

```bash
npm install
npm run seed
npm start
```

Open [http://localhost:3000](http://localhost:3000).

## MongoDB Connection

The app defaults to local MongoDB:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/ecommerceDB
DB_NAME=ecommerceDB
```

For Atlas, put your URI in `.env` like this:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.aboikie.mongodb.net/ecommerceDB?retryWrites=true&w=majority&appName=Cluster0
DB_NAME=ecommerceDB
```

## Main API Routes

- `GET /api/products` supports `search`, `category`, `sort`, `direction`, `limit`, and `missingWarranty=true`
- `POST /api/products` inserts a product with flexible `attributes`
- `PUT /api/products/:id` updates a product
- `DELETE /api/products/:id` deletes a product
- `POST /api/products/:id/reviews` adds a review into the `reviews` array using `$push`
- `GET /api/stats` runs aggregation for sales by category and top products
- `POST /api/seed` recreates sample products, users, and orders

## Example Product Document

```json
{
  "name": "Nova X5 5G",
  "brand": "Orbit",
  "category": "phone",
  "price": 24999,
  "stock": 36,
  "attributes": {
    "ram": "8 GB",
    "storage": "128 GB",
    "battery": "5000 mAh",
    "camera": "64 MP"
  },
  "warrantyMonths": 12,
  "reviews": [
    {
      "userName": "Ananya",
      "rating": 5,
      "comment": "Fast phone and strong battery."
    }
  ]
}
```
