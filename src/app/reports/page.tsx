"use client";

import Link from "next/link";
import { useDemo } from "@/Frontend/components/DemoProvider";
import DemoStartButton from "@/Frontend/components/DemoStartButton";
import AdminAnalytics from "@/Frontend/components/home/admin/AdminAnalytics";

export default function ReportsPage() {
  const { ready, session } = useDemo();
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <Link href="/" className="mb-6 inline-block rounded-full bg-indigo-100 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-200">
        &lt;&lt; Kembali ke Dashboard
      </Link>
      {!ready ? <p className="text-center text-gray-500">Menyiapkan demo...</p>
        : !session ? (
          <section className="text-center">
            <h1 className="text-2xl font-bold text-indigo-700">Mulai demo untuk melihat laporan</h1>
            <DemoStartButton />
          </section>
        ) : session.role !== "admin"
          ? <p className="text-center text-gray-600">Ganti ke tampilan Admin melalui banner untuk melihat laporan demo.</p>
          : <AdminAnalytics />}
    </main>
  );
}
