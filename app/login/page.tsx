import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";

export default function Login() {
  return (
    <main className="center">
      <Suspense fallback="Loading…">
        <SignIn routing="hash" signUpUrl="/signup" fallbackRedirectUrl="/" />
      </Suspense>
    </main>
  );
}
