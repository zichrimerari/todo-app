import { ClerkProvider } from "@clerk/nextjs";
import "@fontsource-variable/dm-sans/index.css";
import "../src/frontend/style.css";

export const metadata = {
  title: "Tidy — My lists",
  description: "A simple home for your to-do lists.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ClerkProvider
          signInUrl="/login"
          signUpUrl="/signup"
          appearance={{
            variables: { colorPrimary: "#246152" },
            elements: {
              socialButtonsBlockButton: { display: "none" },
              socialButtonsProviderIconButton: { display: "none" },
              dividerRow: { display: "none" },
            },
          }}
        >
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
