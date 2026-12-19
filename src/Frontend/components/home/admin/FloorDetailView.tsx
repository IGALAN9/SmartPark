"use client";

import { useState } from "react";
import { findFloor } from "@/lib/demo";
import { useDemo } from "../../DemoProvider";
import UpdateSlotModal from "./UpdateSlotModal"; 

type Slot = {
  _id: string;
  slot_code: string;
  status: "Available" | "Booked" | "Occupied";
};

type FloorDetailProps = {
  floor: {
    id: string; 
    mallName: string;
    floorName: string;
  };
  onBack: () => void; 
};

export default function FloorDetailView({ floor, onBack }: FloorDetailProps) {
  const { session, dispatch } = useDemo();
  const currentFloor = findFloor(session, floor.id);
  const slots = currentFloor?.slots ?? [];
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);

  // Menangani penambahan slot parkir baru
  const handleAddSlot = () => {
    try {
      dispatch({ type: "add-slot", floorId: floor.id });
    } catch (e) {
      alert(e instanceof Error ? e.message : "Terjadi kesalahan");
    }
  };

  // Menangani penghapusan slot parkir
  const handleDeleteSlot = (slotId: string, slotCode: string) => {
    if (!window.confirm(`Yakin ingin menghapus slot "${slotCode}"?`)) return;
    try {
      dispatch({ type: "delete-slot", slotId });
    } catch (e) {
      alert(e instanceof Error ? e.message : "Terjadi kesalahan");
    }
  };

  const getStatusColor = (status: Slot["status"]) => {
    switch (status) {
      case "Available": return "bg-green-500 hover:bg-green-600";
      case "Booked": return "bg-yellow-400 hover:bg-yellow-500";
      case "Occupied": return "bg-red-600 hover:bg-red-700";
    }
  };

  // Menangani klik pada slot untuk membuka modal update
  const handleSlotClick = (slot: Slot) => {
    setSelectedSlot(slot);
  };
  
  // Data slot diperbarui otomatis dari demo store.
  const handleModalSuccess = () => {
    setSelectedSlot(null);
  };

  return (
    <div className="w-full max-w-4xl mx-auto py-8 px-4">
      <button
        onClick={onBack}
        className="mb-4 px-4 py-2 bg-indigo-100 text-indigo-700 rounded-full font-medium text-sm hover:bg-indigo-200"
      >
        &lt;&lt; Back to Mall List
      </button>

      <h2 className="text-3xl font-bold text-center text-indigo-600">{floor.mallName}</h2>
      <p className="text-xl font-semibold text-center text-gray-700 mb-6">{floor.floorName}</p>

      <div className="flex items-center justify-center gap-6 mb-8">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-green-500"></div>
          <span className="text-sm font-medium">Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-yellow-400"></div>
          <span className="text-sm font-medium">Booked</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-red-600"></div>
          <span className="text-sm font-medium">Occupied</span>
        </div>
      </div>

      {!currentFloor && <p role="status" className="text-center text-gray-600">Lantai ini sudah dihapus. Kembali ke daftar mall.</p>}

      <div className="flex flex-wrap justify-center gap-4 p-4 bg-white rounded-lg shadow">
        
        {slots.map((slot, index) => (
          <div 
            key={slot._id} 
            className={`relative ${(index + 1) % 3 === 0 ? 'mr-8' : ''}`}
          >
            <button
              onClick={() => handleSlotClick(slot)}
              className={`w-16 h-16 rounded-lg text-white font-bold text-xl ${getStatusColor(slot.status)} transition-colors`}
            >
              {slot.slot_code}
            </button>
            <button
              onClick={() => handleDeleteSlot(slot._id, slot.slot_code)}
              className="absolute -top-2 -right-2 w-6 h-6 bg-gray-700 text-white rounded-full text-sm font-bold flex items-center justify-center hover:bg-red-600"
              title="Delete slot"
            >
              &times;
            </button>
          </div>
        ))}
        
        <button
          onClick={handleAddSlot}
          disabled={!currentFloor}
          className="w-16 h-16 rounded-lg bg-gray-200 text-gray-600 font-bold text-3xl flex items-center justify-center hover:bg-gray-300"
          title="Add new slot"
        >
          +
        </button>
      </div>

      {selectedSlot && (
        <UpdateSlotModal
          slot={selectedSlot}
          onClose={() => setSelectedSlot(null)}
          onSuccess={handleModalSuccess}
        />
      )}
    </div>
  );
}
