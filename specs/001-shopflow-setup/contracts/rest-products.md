# Contract: Product Service REST API

**Service**: Product Service (NestJS)
**Base URL**: `http://localhost:3002` (local dev)
**Auth**: None (Phase 1)

---

## GET /health

Returns service health status.

**Response 200**:
```json
{ "status": "ok" }
```

---

## GET /products

Returns all available products.

**Response 200**:
```json
[
  {
    "id": "64a1f2e3b4c5d6e7f8a9b0c1",
    "name": "Laptop Pro 15",
    "description": "High-performance laptop",
    "price": 1299.99,
    "stock": 50
  }
]
```

Returns `[]` (empty array, not an error) when the catalog is empty.

---

## GET /products/:id

Returns a single product by ID.

**Path params**:
- `id` — MongoDB ObjectId string

**Response 200**:
```json
{
  "id": "64a1f2e3b4c5d6e7f8a9b0c1",
  "name": "Laptop Pro 15",
  "description": "High-performance laptop",
  "price": 1299.99,
  "stock": 50
}
```

**Response 404**:
```json
{ "statusCode": 404, "message": "Product not found" }
```

---

## Error format (all endpoints)

```json
{
  "statusCode": number,
  "message": string | string[],
  "error": string
}
```
