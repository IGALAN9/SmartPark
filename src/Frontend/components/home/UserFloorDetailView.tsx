"use client";

import { useState } from "react";
import { allSlots, DEMO_VISITOR_ID, findFloor } from "@/lib/demo";
import { useDemo } from "../DemoProvider";
import BookingModal from "./BookingModal"; 

type Slot = {
  _id: string;
  slot_code: string;
  status: "Available" | "Booked" | "Occupied";
  isBookedByMe: boolean; 
};
type FloorDetailProps = {
  floor: {
    id: string; // lotId
    mallName: string;
    floorName: string;
  };
  onBack: () => void;
};

export default function UserFloorDetailView({ floor, onBack }: FloorDetailProps) {
  const { session } = useDemo();
  const currentFloor = findFloor(session, floor.id);
  const slots: Slot[] = currentFloor?.slots.map((slot) => ({
    ...slot, isBookedByMe: slot.bookedBy === DEMO_VISITOR_ID,
  })) ?? [];
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  
  const userHasBooking = session ? allSlots(session).some((slot) => slot.bookedBy === DEMO_VISITOR_ID) : false;

  const getStatusColor = (slot: Slot) => {
    // Jika slot adalah booking milik user
    if (slot.isBookedByMe) {
        return "bg-blue-500 hover:bg-blue-600";
    }
    if (slot.status === "Available" && userHasBooking) {
        return "bg-green-500 opacity-30"; 
    }
    switch (slot.status) {
      case "Available": return "bg-green-500 hover:bg-green-600";
      case "Booked": return "bg-yellow-400 opacity-70"; 
      case "Occupied": return "bg-red-600 opacity-70"; 
    }
  };
  
  // Menangani klik slot
  const handleSlotClick = (slot: Slot) => {
    if ((slot.status === "Available" && !userHasBooking) || slot.isBookedByMe) {
        setSelectedSlot(slot);
    }
  };
  
  // Data slot diperbarui otomatis dari demo store.
  const handleModalSuccess = () => {
    setSelectedSlot(null);
  };

  return (
    <div className="w-full max-w-4xl mx-auto py-8 px-4">
      <button onClick={onBack} className="mb-4 px-4 py-2 bg-indigo-100 text-indigo-700 rounded-full font-medium text-sm hover:bg-indigo-200">
        &lt;&lt; Back
      </button>
      <h2 className="text-3xl font-bold text-center text-indigo-600">{floor.mallName}</h2>
      <p className="text-xl font-semibold text-center text-gray-700 mb-6">{floor.floorName}</p>

      <div className="flex flex-wrap items-center justify-center gap-4 mb-8">
        <div className="flex items-center gap-2"><div className="w-5 h-5 rounded bg-green-500"></div><span className="text-sm">Available</span></div>
        <div className="flex items-center gap-2"><div className="w-5 h-5 rounded bg-blue-500"></div><span className="text-sm">My Booking</span></div>
        <div className="flex items-center gap-2"><div className="w-5 h-5 rounded bg-yellow-400"></div><span className="text-sm">Booked</span></div>
        <div className="flex items-center gap-2"><div className="w-5 h-5 rounded bg-red-600"></div><span className="text-sm">Occupied</span></div>
      </div>

      {!currentFloor && <p role="status" className="text-center text-gray-600">Lantai ini sudah dihapus. Kembali ke daftar mall.</p>}
      {currentFloor && slots.length === 0 && <p className="text-center text-gray-600">Belum ada slot. Tambahkan melalui tampilan admin.</p>}

      <div className="flex flex-wrap justify-center gap-4 p-4 bg-white rounded-lg shadow">
        {slots.map((slot, index) => (
          <div 
            key={slot._id} 
            className={`relative ${(index + 1) % 3 === 0 ? 'mr-8' : ''}`}
          >
            <button
              onClick={() => handleSlotClick(slot)}
              disabled={
                slot.status === 'Occupied' || 
                (slot.status === 'Booked' && !slot.isBookedByMe) ||
                (slot.status === 'Available' && userHasBooking) 
              }
              className={`w-16 h-16 rounded-lg text-white font-bold text-xl ${getStatusColor(slot)} transition-colors disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {slot.slot_code}
            </button>
          </div>
        ))}
      </div>

      {selectedSlot && (
        <BookingModal
          slot={selectedSlot}
          onClose={() => setSelectedSlot(null)}
          onSuccess={handleModalSuccess}
        />
      )}
    </div>
  );
}
