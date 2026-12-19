"use client";

import { useState } from "react";
import { useDemo } from "./DemoProvider";

export default function DemoSessionBanner() {
  const { session, now, notice, storageWarning, dispatch } = useDemo();
  const [error, setError] = useState("");
  const remaining = session ? Math.max(0, Math.ceil((session.expiresAt - now) / 1000)) : 0;
  const countdown = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;

  return (
    <>
      {session && (
        <aside className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm text-amber-950">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <strong>Mode Demo · {session.role === "admin" ? "Admin" : "Pengguna"}</strong>
            <span>Sisa waktu: <strong role="timer">{countdown}</strong></span>
            <button
              type="button"
              onClick={() => {
                try {
                  setError("");
                  dispatch({ type: "switch-role", role: session.role === "admin" ? "user" : "admin" });
                } catch (error) {
                  setError(error instanceof Error ? error.message : "Gagal mengganti peran.");
                }
              }}
              className="rounded-full bg-amber-200 px-4 py-1 font-semibold hover:bg-amber-300"
            >
              Coba sebagai {session.role === "admin" ? "Pengguna" : "Admin"}
            </button>
          </div>
          <p className="mt-1">Simulasi, bukan booking sungguhan. Perubahan hanya ada di browser ini selama 20 menit.</p>
          {error && <p role="alert" className="mt-1 text-red-700">{error}</p>}
        </aside>
      )}
      {!session && notice && <p role="status" className="bg-indigo-50 px-4 py-3 text-center text-sm text-indigo-800">{notice}</p>}
      {storageWarning && <p role="alert" className="bg-amber-100 px-4 py-3 text-center text-sm text-amber-950">{storageWarning}</p>}
    </>
  );
}
