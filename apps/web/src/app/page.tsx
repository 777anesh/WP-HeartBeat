import { redirect } from "next/navigation";

import { LandingPage } from "@/components/marketing/landing-page";
import { getSessionUser } from "@/lib/auth";

export default async function HomePage() {
  const user = await getSessionUser();

  if (user) {
    redirect("/admin");
  }

  return <LandingPage />;
}
