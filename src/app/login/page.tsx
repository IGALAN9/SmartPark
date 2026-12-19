import { redirect } from "next/navigation";

// Keep old bookmarks working; this demo no longer has real accounts.
export default function LoginPage() {
  redirect("/");
}
