import { SignUp } from "@clerk/nextjs";
import SessionGate from "../../src/frontend/SessionGate";
import { Suspense } from "react";

export default function Signup() {
  return (
    <SessionGate guestOnly>
      <main className="center">
        <Suspense fallback="Loading…">
          <SignUp routing="hash" signInUrl="/login" forceRedirectUrl="/" />
        </Suspense>
      </main>
    </SessionGate>
  );
}
