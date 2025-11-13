import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useReactToPrint } from "react-to-print";

export default function Billing() {
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [cart, setCart] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);

  const billRef = useRef(null);

  // Fetch products
  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await axios.get("/api/products");
      const productsData = Array.isArray(res.data) ? res.data : res.data.products || [];
      setProducts(productsData);
    } catch (err) {
      console.error("Error fetching products:", err);
      setProducts([]);
    }
  };

  // Search handler
  const handleSearch = (e) => {
    setSearchTerm(e.target.value.toLowerCase());
  };

   const addToCart = (product) => {
    const existing = cart.find((c) => c._id === product._id);
    const inCartQty = existing ? existing.qty : 0;

    if (inCartQty + 1 > product.stock) {
      alert(`Cannot add more than ${product.stock} units of ${product.name}`);
      return;
    }

    if (existing) {
      setCart(
        cart.map((c) =>
          c._id === product._id ? { ...c, qty: c.qty + 1 } : c
        )
      );
    } else {
      setCart([...cart, { ...product, qty: 1 }]);
    }
  };

  // Decrease qty
  const decreaseQty = (id) => {
    setCart(
      cart
        .map((c) => (c._id === id ? { ...c, qty: c.qty - 1 } : c))
        .filter((c) => c.qty > 0)
    );
  };

  // Manual qty update
  const updateQty = (id, value) => {
    const qty = Number(value);
    const product = products.find((p) => p._id === id);
    if (!product) return;

    if (isNaN(qty) || qty <= 0) return;
    if (qty > product.stock) {
      alert(`Cannot set quantity higher than stock (${product.stock})`);
      return;
    }

    setCart(cart.map((c) => (c._id === id ? { ...c, qty } : c)));
  };

  const saveBillToBackend = async () => {
    const items = cart.map((item) => ({
      productId: item._id,
      name: item.name,
      price: Number(item.price),
      qty: item.qty,
      subtotal: item.qty * Number(item.price),
    }));

    const total = items.reduce((sum, i) => sum + i.subtotal, 0);

    try {
      await axios.post("/api/bills", { items, total });
      console.log("Bill saved to DB");
    } catch (err) {
      console.error("Failed to save bill:", err);
      alert("Bill saved locally but failed to sync with server");
    }
  };

  const updateStockBackend = async () => {
    try {
      await Promise.all(
        cart.map((item) =>
          axios.put(`/api/products/${item._id}`, {
            stock: item.stock - item.qty,
          })
        )
      );
      await saveBillToBackend();
      alert("Stock updated & Bill saved!");
      setCart([]);
      fetchProducts();
    } catch (err) {
      console.error("Error updating stock or saving bill:", err);
      alert("Failed to update stock or save bill");
    }
  };

  const productsPerPage = 4;

  const totalPages = Math.ceil(products.length / productsPerPage);
  const startIndex = (currentPage - 1) * productsPerPage;
  const paginatedProducts = products.slice(startIndex, startIndex + productsPerPage);

  const goToPrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  const goToNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  // Print handler
  const handlePrint = useReactToPrint({
    contentRef: billRef,
    documentTitle: "Bill",
    onAfterPrint: updateStockBackend,
  });

  // Filter cart
  const filteredCart = cart.filter((item) =>
    item.name.toLowerCase().includes(searchTerm)
  );

  const total = filteredCart.reduce(
    (sum, item) => sum + item.qty * Number(item.price),
    0
  );

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto bg-gray-50 min-h-screen">

      <h2 className="text-2xl md:text-3xl font-bold text-center mb-6 text-blue-700">
        Billing Counter
      </h2>

      {/* Search */}
      <div className="mb-6">
        <input
          type="text"
          placeholder="Search bill items..."
          value={searchTerm}
          onChange={handleSearch}
          className="border border-gray-300 rounded-lg px-4 py-2 w-full focus:ring-2 focus:ring-blue-500 outline-none transition"
        />
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mb-8">
        {paginatedProducts.map((p) => (
          <div
            key={p._id}
            onClick={() => addToCart(p)}
            className="bg-white border rounded-lg p-4 shadow hover:shadow-md cursor-pointer transition transform hover:scale-105"
          >
            <h3 className="font-semibold text-sm truncate">{p.name}</h3>
            <p className="text-xs text-gray-600">Stock: {p.stock}</p>
            <p className="text-green-600 font-bold">₹{p.price}</p>
          </div>
        ))}
      </div>

      {/* Pagination Controls */}
      <div className="flex justify-center items-center gap-4 mb-8">
        <button
          onClick={goToPrevPage}
          disabled={currentPage === 1}
          className={`px-4 py-2 rounded-md border ${currentPage === 1
            ? "bg-gray-200 text-gray-400 cursor-not-allowed"
            : "bg-blue-600 text-white hover:bg-blue-700"
            }`}
        >
          Previous
        </button>

        <span className="font-medium text-gray-700">
          Page {currentPage} of {totalPages || 1}
        </span>

        <button
          onClick={goToNextPage}
          disabled={currentPage === totalPages || totalPages === 0}
          className={`px-4 py-2 rounded-md border ${currentPage === totalPages || totalPages === 0
            ? "bg-gray-200 text-gray-400 cursor-not-allowed"
            : "bg-blue-600 text-white hover:bg-blue-700"
            }`}
        >
          Next
        </button>
      </div>

      {/* Printable Bill */}
      <div ref={billRef} className="bg-white p-6 rounded-xl shadow-lg print:shadow-none print:p-0">
        <div className="text-center mb-4 print:mb-2">
          <h1 className="text-2xl font-bold print:text-xl">SHOP BILL</h1>
          <p className="text-sm text-gray-600 print:text-xs">
            {new Date().toLocaleString()}
          </p>
        </div>

        <table className="w-full border-collapse text-sm print:text-xs">
          <thead>
            <tr className="bg-gray-100 print:bg-gray-50">
              <th className="border p-2 text-left print:p-1">S.No</th>
              <th className="border p-2 text-left print:p-1">Item</th>
              <th className="border p-2 text-center print:p-1">Qty</th>
              <th className="border p-2 text-center print:p-1">Price</th>
              <th className="border p-2 text-right print:p-1">Total</th>
            </tr>
          </thead>
          <tbody>
            {filteredCart.length > 0 ? (
              filteredCart.map((item, i) => (
                <tr key={item._id}>
                  <td className="border p-2 print:p-1">{i + 1}</td>
                  <td className="border p-2 print:p-1">{item.name}</td>
                  <td className="border p-2 text-center print:p-1">{item.qty}</td>
                  <td className="border p-2 text-center print:p-1">₹{item.price}</td>
                  <td className="border p-2 text-right print:p-1">
                    ₹{(item.qty * Number(item.price)).toFixed(2)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={5}
                  className="border p-6 text-center text-gray-500 print:hidden"
                >
                  No items in bill
                </td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={4} className="border p-2 text-right font-bold print:p-1">
                Grand Total:
              </td>
              <td className="border p-2 text-right font-bold print:p-1">
                ₹{total.toFixed(2)}
              </td>
            </tr>
          </tfoot>
        </table>

        <div className="mt-6 text-center print:mt-4">
          <p className="text-xs text-gray-600 print:text-xs">
            Thank you for shopping!
          </p>
        </div>
      </div>

      {/* Print Button */}
      <div className="text-center mt-6 print:hidden">
        <button
          onClick={handlePrint}
          disabled={cart.length === 0}
          className={`px-6 py-3 rounded-lg font-medium text-white transition shadow-lg ${cart.length === 0
            ? "bg-gray-400 cursor-not-allowed"
            : "bg-green-600 hover:bg-green-700"
            }`}
        >
          {cart.length === 0 ? "Add Items to Print" : "Print Bill"}
        </button>
      </div>

      {/* Manual Qty Controls */}
      <div className="print:hidden mt-6 space-y-2">
        {cart.map((item) => (
          <div
            key={item._id}
            className="flex items-center justify-between bg-gray-100 p-3 rounded"
          >
            <span className="font-medium">{item.name}</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => decreaseQty(item._id)}
                className="bg-red-500 text-white w-8 h-8 rounded-full flex items-center justify-center text-lg"
              >
                −
              </button>
              <input
                type="number"
                min="1"
                max={item.stock}
                value={item.qty}
                onChange={(e) => updateQty(item._id, e.target.value)}
                className="w-16 text-center border rounded px-2"
              />
              <button
                onClick={() => addToCart(item)}
                className="bg-blue-500 text-white w-8 h-8 rounded-full flex items-center justify-center text-lg"
              >
                +
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}