import { redirect } from "next/navigation";

// The system opens on the sign-in screen. Guests can continue to the public
// site from the login page without creating an account.
export default function RootPage() {
  redirect("/masuk");
}
