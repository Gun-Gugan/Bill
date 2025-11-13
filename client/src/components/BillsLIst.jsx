import { useState, useEffect, useRef } from "react";
import api from "../api";
import { format } from "date-fns";
import { useReactToPrint } from "react-to-print";

export default function BillsList() {
  const [bills, setBills] = useState([]);
  const [searchDate, setSearchDate] = useState("");
  const [selectedBill, setSelectedBill] = useState(null);
  const [editingBill, setEditingBill] = useState(null);
  const [cart, setCart] = useState([]);
  const [originalCart, setOriginalCart] = useState([]);
  const [products, setProducts] = useState([]);
  const [productSearch, setProductSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [printReady, setPrintReady] = useState(false);
  const printRef = useRef();

  useEffect(() => {
    fetchBills();
    fetchProducts();
  }, []);

  const fetchBills = async () => {
    try {
      const res = await api.get("/bills");
      setBills(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await api.get("/products");
      setProducts(res.data || []);
    } catch (err) {
      console.error("Failed to load products", err);
    }
  };

  const filteredBills = searchDate
    ? bills.filter((bill) => format(new Date(bill.createdAt), "yyyy-MM-dd") === searchDate)
    : bills;

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(productSearch.toLowerCase())
  );

  const startEdit = (bill) => {
    setEditingBill(bill);
    const cartItems = bill.items.map((i) => ({
      _id: i.productId,
      name: i.name,
      price: i.price,
      qty: i.qty,
    }));
    setCart(cartItems);
    setOriginalCart(JSON.parse(JSON.stringify(cartItems)));
    setProductSearch("");
  };

  const addToCart = (product) => {
    const exists = cart.find((item) => item._id === product._id);
    if (exists) {
      updateQty(product._id, exists.qty + 1);
    } else {
      setCart((prev) => [...prev, { ...product, qty: 1 }]);
      setOriginalCart((prev) => [...prev, { ...product, qty: 0 }]);
    }
    setProductSearch("");
  };

  const updateQty = async (id, newQty) => {
    if (newQty < 0) return;
    const item = cart.find((i) => i._id === id);
    if (!item) return;
    const originalItem = originalCart.find((i) => i._id === id) || { qty: 0 };
    const qtyDiff = newQty - originalItem.qty;

    if (qtyDiff !== 0) {
      try {
        if (qtyDiff > 0) {
          await api.patch(`/products/${id}/reduce-stock`, { qty: qtyDiff });
        } else {
          await api.patch(`/products/${id}/add-stock`, { qty: Math.abs(qtyDiff) });
        }
      } catch (err) {
        alert("Stock update failed! Reverting...");
        return;
      }
    }

    setCart((prev) => prev.map((i) => (i._id === id ? { ...i, qty: newQty } : i)));
    setOriginalCart((prev) => prev.map((i) => (i._id === id ? { ...i, qty: newQty } : i)));
  };

  const removeItem = (id) => {
    const item = cart.find((i) => i._id === id);
    if (item) updateQty(id, 0);
    setCart((prev) => prev.filter((i) => i._id !== id));
  };

  const saveEdit = async () => {
    if (cart.length === 0) return alert("Cannot save empty bill!");

    const items = cart.map((i) => ({
      productId: i._id,
      name: i.name,
      price: i.price,
      qty: i.qty,
      subtotal: i.qty * i.price,
    }));
    const total = items.reduce((sum, item) => sum + item.subtotal, 0);

    try {
      setSaving(true);
      await api.put(`/bills/${editingBill._id}`, { items, total });
      alert("Bill updated & stock synced!");
      setEditingBill(null);
      setCart([]);
      setOriginalCart([]);
      setProductSearch("");
      fetchBills();
    } catch (err) {
      alert("Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const bill = bills.find(b => b._id === deleteId);
    if (!bill) return;

    try {
      setDeleting(true);
      for (const item of bill.items) {
        await api.patch(`/products/${item.productId}/add-stock`, { qty: item.qty });
      }
      await api.delete(`/bills/${deleteId}`);
      setBills(prev => prev.filter(b => b._id !== deleteId));
      setDeleteId(null);
      alert("Bill deleted & stock restored!");
    } catch (err) {
      alert("Delete failed.");
    } finally {
      setDeleting(false);
    }
  };

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: selectedBill ? `Bill_${selectedBill._id.slice(-6)}` : "Bill",
    onAfterPrint: () => { setSelectedBill(null); setPrintReady(false); },
  });

  const triggerPrint = (bill) => {
    setSelectedBill(bill);
    setPrintReady(true);
    setTimeout(() => printRef.current && handlePrint(), 300);
  };

  const printFromEdit = () => {
    const tempBill = {
      ...editingBill,
      items: cart.map(i => ({ productId: i._id, name: i.name, price: i.price, qty: i.qty })),
      total: cart.reduce((sum, i) => sum + i.qty * i.price, 0),
    };
    triggerPrint(tempBill);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl font-medium text-gray-600">Loading bills...</div>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-5xl mx-auto font-sans">

      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-3xl font-bold text-gray-800">Bills History</h1>
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={searchDate}
            onChange={(e) => setSearchDate(e.target.value)}
            className="border border-gray-300 rounded-md px-4 py-2 text-base"
          />
          {searchDate && (
            <button onClick={() => setSearchDate("")} className="text-red-600 underline text-sm">
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Bills Table */}
      {filteredBills.length === 0 ? (
        <div className="text-center py-20 text-gray-500 text-lg">
          {searchDate ? "No bills found for this date." : "No bills yet!"}
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-100 border-b">
              <tr>
                <th className="text-left p-4 font-medium text-gray-700">Date & Time</th>
                <th className="text-center p-4 font-medium text-gray-700">Items</th>
                <th className="text-right p-4 font-medium text-gray-700">Total</th>
                <th className="text-center p-4 font-medium text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBills.map((bill) => (
                <tr key={bill._id} className="border-b hover:bg-gray-50">
                  <td className="p-4">
                    <div className="font-medium">{format(new Date(bill.createdAt), "dd MMM yyyy")}</div>
                    <div className="text-sm text-gray-500">{format(new Date(bill.createdAt), "hh:mm a")}</div>
                  </td>
                  <td className="text-center p-4">{bill.items.length}</td>
                  <td className="text-right p-4 font-bold text-green-700">₹{bill.total.toFixed(2)}</td>
                  <td className="text-center p-4 space-x-2">
                    <button onClick={() => triggerPrint(bill)} className="text-green-600 hover:underline">Print</button>
                    <button onClick={() => startEdit(bill)} className="text-blue-600 hover:underline">Edit</button>
                    <button onClick={() => setDeleteId(bill._id)} className="text-red-600 hover:underline">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* EDIT MODAL */}
      {editingBill && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-3xl w-full max-h-screen overflow-y-auto">
            <div className="p-62 border-b flex justify-between items-center">
              <h2 className="text-xl font-bold">Edit Bill</h2>
              <button onClick={printFromEdit} className="text-green-600 font-medium hover:underline">
                Print Preview
              </button>
            </div>

            <div className="p-6">
              <input
                type="text"
                placeholder="Search products..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-4 py-2 mb-4"
              />
              {productSearch && filteredProducts.length > 0 && (
                <div className="border rounded-md mb-4 max-h-48 overflow-y-auto">
                  {filteredProducts.map((p) => (
                    <div
                      key={p._id}
                      onClick={() => addToCart(p)}
                      className="p-3 border-b hover:bg-gray-50 cursor-pointer"
                    >
                      {p.name} - ₹{p.price.toFixed(2)}
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-3">
                {cart.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No items in cart</p>
                ) : (
                  cart.map((item) => (
                    <div key={item._id} className="flex items-center justify-between border rounded-md p-4">
                      <div>
                        <div className="font-medium">{item.name}</div>
                        <div className="text-sm text-gray-600">₹{item.price.toFixed(2)} each</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button onClick={() => updateQty(item._id, item.qty - 1)} className="w-8 h-8 bg-red-500 text-white rounded">-</button>
                        <input
                          type="number"
                          value={item.qty}
                          onChange={(e) => updateQty(item._id, parseInt(e.target.value) || 0)}
                          className="w-16 text-center border rounded"
                        />
                        <button onClick={() => updateQty(item._id, item.qty + 1)} className="w-8 h-8 bg-green-500 text-white rounded">+</button>
                        <button onClick={() => removeItem(item._id)} className="text-red-600">Remove</button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-6 text-right text-2xl font-bold text-green-700">
                Total: ₹{cart.reduce((sum, i) => sum + i.qty * i.price, 0).toFixed(2)}
              </div>
            </div>

            <div className="p-4 border-t flex justify-end gap-4">
              <button
                onClick={() => {
                  setEditingBill(null);
                  setCart([]);
                  setOriginalCart([]);
                  setProductSearch("");
                }}
                className="px-6 py-2 border border-gray-400 rounded-md"
              >
                Cancel
              </button>
              <button
                onClick={saveEdit}
                disabled={saving || cart.length === 0}
                className="px-8 py-2 bg-blue-600 text-white rounded-md disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM */}
      {deleteId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-lg text-center">
            <h2 className="text-2xl font-bold mb-4">Delete Bill?</h2>
            <p className="mb-6">Stock will be restored automatically.</p>
<div className="space-x-4">
  <button
    onClick={() => setDeleteId(null)}
    className="px-6 py-2 border rounded-md text-gray-700 hover:bg-gray-200 transition duration-200"
  >
    Cancel
  </button>

  <button
    onClick={handleDelete}
    disabled={deleting}
    className={`px-8 py-2 rounded-md text-white transition duration-200 ${
      deleting
        ? "bg-red-400 cursor-not-allowed"
        : "bg-red-600 hover:bg-red-700"
    }`}
  >
    {deleting ? "Deleting..." : "Delete"}
  </button>
</div>

          </div>
        </div>
      )}

      {/* HIDDEN PRINT */}
      {selectedBill && printReady && (
        <div style={{ position: "absolute", left: "-9999px", width: "80mm" }}>
          <div ref={printRef} className="bg-white p-4 text-xs font-mono">
            <div className="text-center border-b pb-2 mb-2">
              <h1 className="text-lg font-bold">SHOP BILL</h1>
              <p>{format(new Date(selectedBill.createdAt), "dd MMM yyyy hh:mm a")}</p>
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left">Item</th>
                  <th className="text-center">Qty</th>
                  <th className="text-right">Price</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {selectedBill.items.map((item, i) => (
                  <tr key={i}>
                    <td>{item.name}</td>
                    <td className="text-center">{item.qty}</td>
                    <td className="text-right">₹{Number(item.price).toFixed(2)}</td>
                    <td className="text-right">₹{(item.qty * item.price).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t mt-2 pt-2 text-right font-bold">
              Grand Total: ₹{selectedBill.total.toFixed(2)}
            </div>
            <div className="text-center mt-4 text-xs">Thank you!</div>
          </div>
        </div>
      )}
    </div>
  );
}