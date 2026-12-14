import { SignIn } from "@clerk/nextjs";
import SessionGate from "../../src/frontend/SessionGate";
import { Suspense } from "react";

export default function Login() {
  return (
    <SessionGate guestOnly>
      <main className="center">
        <Suspense fallback="Loading…">
          <SignIn routing="hash" signUpUrl="/signup" forceRedirectUrl="/" />
        </Suspense>
      </main>
    </SessionGate>
  );
}
