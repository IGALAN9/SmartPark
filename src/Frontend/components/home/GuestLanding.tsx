import DemoStartButton from "../DemoStartButton";

export default function GuestLanding() {
  return (
    <section className="text-center space-y-5">
      <h1 className="text-4xl md:text-5xl font-extrabold text-indigo-600">
        SMARTPARK
      </h1>
      <p className="text-gray-600 text-lg">
        Coba pengalaman parkir cerdas bersama SmartPark
      </p>
      <div className="mx-auto max-w-lg space-y-2 rounded-2xl bg-white p-6 text-left text-sm text-gray-600 shadow-sm">
        <p><strong>1.</strong> Mulai dengan contoh mall, lantai, dan slot yang sudah tersedia.</p>
        <p><strong>2.</strong> Kelola data sebagai admin, lalu ganti ke pengguna untuk mencoba booking.</p>
        <p><strong>3.</strong> Semua perubahan bersifat simulasi dan direset setelah 20 menit.</p>
      </div>
      <DemoStartButton />
    </section>
  );
}
