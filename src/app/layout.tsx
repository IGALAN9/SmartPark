import "./globals.css";
import Footer from "@/Frontend/components/Footer";
import DemoSessionBanner from "@/Frontend/components/DemoSessionBanner";
import DemoProvider from "@/Frontend/components/DemoProvider";
import Navbar from "@/Frontend/components/Navbar";

export const metadata = {
  title: "SMARTPARK — Demo Interaktif",
  description: "Demo pengelolaan dan booking parkir tanpa akun. Coba sebagai admin atau pengguna selama 20 menit.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-zinc-100 text-zinc-900 antialiased">
        <DemoProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <DemoSessionBanner />
            <div className="flex-1">{children}</div>
            <Footer />
          </div>
        </DemoProvider>
      </body>
    </html>
  );
}
