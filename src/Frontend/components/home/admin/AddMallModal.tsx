"use client";

import { useState } from "react";
import { useDemo } from "../../DemoProvider";

type AddMallModalProps = {
  onClose: () => void;
  onSuccess: () => void;
};

export default function AddMallModal({ onClose, onSuccess }: AddMallModalProps) {
  const { dispatch } = useDemo();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fungsi untuk menangani submit form
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      dispatch({ type: "add-mall", name, address });
      
      onSuccess(); 

    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md">
        <h3 className="text-2xl font-bold text-center text-indigo-600 mb-6">
          ADD MALL
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="mall-name" className="block text-sm font-medium text-gray-700 mb-1">
              Mall Name
            </label>
            <input
              id="mall-name"
              maxLength={100}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>
          <div>
            <label htmlFor="mall-address" className="block text-sm font-medium text-gray-700 mb-1">
              Mall Address
            </label>
            <input
              id="mall-address"
              maxLength={300}
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-4">
             <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-full text-gray-700 hover:bg-gray-100"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 rounded-full bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50"
              disabled={loading}
            >
              {loading ? "Adding..." : "Add Mall"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
