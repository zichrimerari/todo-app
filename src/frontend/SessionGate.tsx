"use client";

import { useAuth } from "@clerk/nextjs";
import { redirect } from "next/navigation";

export default function SessionGate({
  children,
  guestOnly = false,
}: {
  children: React.ReactNode;
  guestOnly?: boolean;
}) {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) return <main className="center">Loading…</main>;
  if (guestOnly && isSignedIn) redirect("/");
  if (!guestOnly && !isSignedIn) redirect("/login");

  return children;
}
