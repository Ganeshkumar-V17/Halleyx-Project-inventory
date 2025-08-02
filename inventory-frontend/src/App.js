import React, { useState, useEffect } from "react";
import axios from "axios";

export default function App() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({
    name: "",
    category: "electronics",
    price: "",
    stock: ""
  });
  const [editingId, setEditingId] = useState(null);

  const fetchProducts = async () => {
    try {
      const res = await axios.get("http://localhost:5000/products");
      setProducts(res.data);
    } catch (err) {
      console.error("Error fetching products:", err);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const formatPrice = (price) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(price);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async () => {
    try {
      if (editingId) {
        const res = await axios.put(`http://localhost:5000/products/${editingId}`, form);
        setProducts(products.map((p) => (p.id === editingId ? res.data : p)));
        setEditingId(null);
      } else {
        const res = await axios.post("http://localhost:5000/products", form);
        setProducts([...products, res.data]);
      }
      setForm({ name: "", category: "electronics", price: "", stock: "" });
    } catch (err) {
      alert(err.response?.data?.detail || "Error submitting product");
    }
  };

  const deleteProduct = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/products/${id}`);
      setProducts(products.filter((product) => product.id !== id));
    } catch (err) {
      alert("Error deleting product");
    }
  };

  const startEditing = (product) => {
    setForm({
      name: product.name,
      category: product.category,
      price: product.price,
      stock: product.stock
    });
    setEditingId(product.id);
  };

  return (
    <div className="p-4 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Inventory Products</h1>

      <div className="mb-4">
        <input
          type="text"
          name="name"
          placeholder="Name"
          value={form.name}
          onChange={handleChange}
          className="border p-2 w-full mb-2"
        />
        <select
          name="category"
          value={form.category}
          onChange={handleChange}
          className="border p-2 w-full mb-2"
        >
          <option value="electronics">Electronics</option>
          <option value="books">Books</option>
          <option value="clothing">Clothing</option>
        </select>
        <input
          type="number"
          name="price"
          placeholder="Price"
          value={form.price}
          onChange={handleChange}
          className="border p-2 w-full mb-2"
        />
        <input
          type="number"
          name="stock"
          placeholder="Stock"
          value={form.stock}
          onChange={handleChange}
          className="border p-2 w-full mb-2"
        />
        <button
          onClick={handleSubmit}
          className="bg-blue-500 text-white px-4 py-2"
        >
          {editingId ? "Update Product" : "Add Product"}
        </button>
      </div>

      <div className="grid gap-4">
        {products.map((product) => (
          <div
            key={product.id}
            className="product-card p-4 border rounded shadow-sm bg-white"
          >
            <p className="font-semibold">
              {product.name} ({product.category}) - {formatPrice(product.price)}
            </p>
            <p>Stock: {product.stock}</p>
            <div className="mt-2 flex gap-2">
              <button
                onClick={() => startEditing(product)}
                className="bg-yellow-500 text-white px-3 py-1 rounded"
              >
                Edit
              </button>
              <button
                onClick={() => deleteProduct(product.id)}
                className="bg-red-500 text-white px-3 py-1 rounded"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
