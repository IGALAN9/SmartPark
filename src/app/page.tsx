"use client";

import { getDemoUser } from "@/lib/demo";
import { useDemo } from "@/Frontend/components/DemoProvider";
import GuestLanding from "@/Frontend/components/home/GuestLanding";
import UserDashboard from "@/Frontend/components/home/UserDashboard";
import AdminDashboard from "@/Frontend/components/home/AdminDashboard";

export default function HomePage() {
  const { ready, session } = useDemo();
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-8">
      {!ready ? <p className="animate-pulse text-gray-500">Menyiapkan demo...</p>
        : !session ? <GuestLanding />
          : session.role === "admin"
            ? <AdminDashboard key={`${session.id}:admin`} user={getDemoUser(session)} />
            : <UserDashboard key={`${session.id}:user`} user={getDemoUser(session)} />}
    </main>
  );
}
