"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { allSlots } from "@/lib/demo";
import { useDemo } from "../../DemoProvider";

export default function AdminAnalytics() {
  const { session } = useDemo();
  if (!session) return null;
  const slots = allSlots(session);
  const chartData = [
    { name: "Available", value: slots.filter((slot) => slot.status === "Available").length, color: "#10B981" },
    { name: "Booked", value: slots.filter((slot) => slot.status === "Booked").length, color: "#F59E0B" },
    { name: "Occupied", value: slots.filter((slot) => slot.status === "Occupied").length, color: "#EF4444" },
  ];
  const mallStats = session.malls.map((mall) => {
    const mallSlots = mall.floors.flatMap((floor) => floor.slots);
    return {
      id: mall.id,
      name: mall.name,
      total: mallSlots.length,
      unavailable: mallSlots.filter((slot) => slot.status !== "Available").length,
    };
  });

  return (
    <div className="rounded-2xl bg-white p-6 shadow-md">
      <h1 className="mb-2 text-center text-2xl font-bold text-indigo-700">Demo Analytics</h1>
      <p className="mb-6 text-center text-sm text-gray-500">Statistik mengikuti perubahan pada data demo di browser ini.</p>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="flex min-w-0 flex-col items-center">
          <h2 className="mb-2 text-lg font-semibold text-gray-800">Status Slot (Semua Mall)</h2>
          {slots.length > 0 ? (
            <div className="h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="45%"
                    outerRadius={90}
                    isAnimationActive={false}
                    dataKey="value"
                    label={({ value, percent }) => `${value} (${(Number(percent ?? 0) * 100).toFixed(0)}%)`}
                  >
                    {chartData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-12 text-gray-500">Belum ada slot untuk ditampilkan.</p>}
          <p className="mt-4 text-lg font-bold">Total Slots: {slots.length}</p>
          <ul className="mt-2 flex flex-wrap justify-center gap-3 text-sm text-gray-600">
            {chartData.map((entry) => <li key={entry.name}>{entry.name}: {entry.value}</li>)}
          </ul>
        </div>
        <div>
          <h2 className="mb-4 text-lg font-semibold text-gray-800">Keterisian per Mall</h2>
          <div className="space-y-3">
            {mallStats.length === 0 && <p className="text-gray-500">Belum ada mall.</p>}
            {mallStats.map((mall) => (
              <div key={mall.id}>
                <div className="mb-1 flex justify-between gap-2">
                  <span className="font-semibold">{mall.name}</span>
                  <span className="text-sm font-medium">{mall.unavailable} / {mall.total} Booked + Occupied</span>
                </div>
                <div className="h-4 w-full rounded-full bg-gray-200">
                  <div
                    className="h-4 rounded-full bg-indigo-600"
                    style={{ width: `${mall.total ? mall.unavailable / mall.total * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
