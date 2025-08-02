from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, validator
from datetime import datetime, date
from typing import Optional, List

app = FastAPI()

# CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or ["http://localhost:3000"] for stricter access
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory product storage
products = {}
next_id = 1

# Track stock updates
stock_update_tracker = {}  # { product_id: date }

CATEGORIES = {"electronics", "books", "clothing"}

class ProductBase(BaseModel):
    name: str = Field(..., max_length=100)
    category: str
    price: float
    stock: int

    @validator("name")
    def name_not_empty(cls, v):
        if not v.strip():
            raise ValueError("Name must not be empty")
        return v

    @validator("category")
    def category_valid(cls, v):
        if v not in CATEGORIES:
            raise ValueError(f"Category must be one of: {', '.join(CATEGORIES)}")
        return v

    @validator("price")
    def price_valid(cls, v, values):
        category = values.get("category")
        if v < 0:
            raise ValueError("Price must be >= 0")
        if category == "electronics" and v < 10:
            raise ValueError("Price must be >= 10 for electronics")
        return v

    @validator("stock")
    def stock_valid(cls, v):
        if v < 0:
            raise ValueError("Stock must be >= 0")
        return v

class Product(ProductBase):
    id: int
    created_at: datetime
    updated_at: datetime

@app.get("/products", response_model=List[Product])
def list_products():
    return list(products.values())

@app.get("/products/{product_id}", response_model=Product)
def get_product(product_id: int):
    product = products.get(product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@app.post("/products", response_model=Product, status_code=201)
def create_product(data: ProductBase):
    global next_id
    now = datetime.utcnow()
    product = Product(**data.dict(), id=next_id, created_at=now, updated_at=now)
    products[next_id] = product
    next_id += 1
    return product

@app.put("/products/{product_id}", response_model=Product)
def update_product(product_id: int, data: dict):
    existing = products.get(product_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Product not found")

    # Merge updates
    updated_data = existing.dict()
    updated_data.update(data)

    # Validate input
    try:
        new_data = ProductBase(**updated_data)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

    # Stock update rule
    if "stock" in data:
        last_updated = stock_update_tracker.get(product_id)
        if last_updated == date.today():
            raise HTTPException(status_code=400, detail="Stock can only be updated once per calendar day")
        stock_update_tracker[product_id] = date.today()

    now = datetime.utcnow()
    updated = Product(**new_data.dict(), id=product_id, created_at=existing.created_at, updated_at=now)
    products[product_id] = updated
    return updated

@app.delete("/products/{product_id}", status_code=204)
def delete_product(product_id: int):
    if product_id not in products:
        raise HTTPException(status_code=404, detail="Product not found")
    del products[product_id]
    if product_id in stock_update_tracker:
        del stock_update_tracker[product_id]
    return
