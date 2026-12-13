import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";

export default function Signup() {
  return (
    <main className="center">
      <Suspense fallback="Loading…">
        <SignUp routing="hash" signInUrl="/login" fallbackRedirectUrl="/" />
      </Suspense>
    </main>
  );
}
