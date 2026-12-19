"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { DemoRole } from "@/lib/demo";
import { useDemo } from "./DemoProvider";

export default function DemoStartButton() {
  const [error, setError] = useState("");
  const [selectedRole, setSelectedRole] = useState<DemoRole>("admin");
  const noticeRef = useRef<HTMLDialogElement>(null);
  const noticeId = useId();
  const { ready, session, startDemo } = useDemo();
  const router = useRouter();

  const handleStart = () => {
    setError("");
    try {
      startDemo(selectedRole);
      noticeRef.current?.close();
      router.push("/");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Gagal memulai demo.");
    }
  };

  const openNotice = (role: DemoRole) => {
    setSelectedRole(role);
    setError("");
    noticeRef.current?.showModal();
  };

  return (
    <div className="mt-6 text-center">
      {session ? (
        <button
          type="button"
          onClick={() => router.push("/")}
          className="rounded-full border border-indigo-600 px-6 py-2 font-semibold text-indigo-700 hover:bg-indigo-50"
        >
          Kembali ke Demo
        </button>
      ) : (
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => openNotice("admin")}
            disabled={!ready}
            className="rounded-full bg-indigo-600 px-6 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            Demo Admin
          </button>
          <button
            type="button"
            onClick={() => openNotice("user")}
            disabled={!ready}
            className="rounded-full border border-indigo-600 px-6 py-2 font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-60"
          >
            Demo User
          </button>
        </div>
      )}
      <dialog
        ref={noticeRef}
        aria-labelledby={`${noticeId}-title`}
        aria-describedby={`${noticeId}-description`}
        className="relative m-auto w-[calc(100%_-_2rem)] max-w-[485px] rounded-2xl bg-[#ccc7c7] px-6 py-5 text-black shadow-xl backdrop:bg-black/85"
      >
        <h2 id={`${noticeId}-title`} className="text-4xl font-bold text-[#6c5cff]">
          Notice
        </h2>
        <p id={`${noticeId}-description`} className="mt-2 text-left text-base leading-snug sm:text-xl">
          Saat demo dimulai, kamu memiliki waktu 20 menit. Setelah itu, sesi demo berakhir dan semua perubahan akan dihapus.
        </p>
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        <button
          type="button"
          onClick={handleStart}
          className="mx-auto mt-4 block w-full max-w-44 rounded-full bg-[#6c5cff] px-6 py-1 text-xl font-medium text-white hover:bg-[#5b4bea] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-700"
        >
          Paham
        </button>
        <button
          type="button"
          onClick={() => noticeRef.current?.close()}
          aria-label="Batal memulai demo"
          className="absolute right-3 top-2 rounded px-2 py-1 text-xl text-gray-700 hover:text-black"
        >
          &times;
        </button>
      </dialog>
    </div>
  );
}
