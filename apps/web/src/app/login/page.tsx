import Image from "next/image";

import { LoginForm } from "@/components/auth/login-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type LoginPageProps = {
  searchParams: { next?: string; error?: string };
};

export default function LoginPage({ searchParams }: LoginPageProps) {
  const errorMessage =
    searchParams.error === "admin_required"
      ? "Admin access is required for this area."
      : searchParams.error === "invalid_credentials"
        ? "Invalid email or password."
        : null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[hsl(210,20%,96%)] p-4">
      <Card className="w-full max-w-md border-border/80 shadow-lg">
        <CardHeader className="items-center text-center">
          <Image
            src="/logo.png"
            alt="WP Client Monitor"
            width={48}
            height={48}
            className="mb-2"
          />
          <CardTitle>WP Client Monitor</CardTitle>
          <CardDescription>WordPress Site Intelligence</CardDescription>
        </CardHeader>
        <CardContent>
          {errorMessage ? (
            <p className="mb-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {errorMessage}
            </p>
          ) : null}
          <LoginForm redirectTo={searchParams.next ?? "/admin"} />
        </CardContent>
      </Card>
    </main>
  );
}
