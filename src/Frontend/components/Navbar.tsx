"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { getDemoUser } from "@/lib/demo";
import { useDemo } from "./DemoProvider";

export default function Navbar() {
  const { session, endDemo } = useDemo();
  const router = useRouter();
  const user = session ? getDemoUser(session) : null;

  const handleEnd = () => {
    if (!window.confirm("Akhiri demo dan hapus semua perubahan sementara?")) return;
    endDemo();
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/90 shadow backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="text-2xl font-extrabold tracking-wide text-indigo-600">SMARTPARK</Link>
        <nav className="flex flex-wrap items-center gap-3 text-sm">
          {user && (
            <>
              <span className="font-medium text-indigo-600">{user.name}</span>
              <Link href="/" className="text-indigo-700 hover:underline">Dashboard</Link>
              {user.role === "admin" && <Link href="/reports" className="text-indigo-700 hover:underline">Laporan</Link>}
              <button onClick={handleEnd} className="rounded-full bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700">
                Akhiri Demo
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
