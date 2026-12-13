import "@fontsource-variable/dm-sans/index.css";
import "./style.css";

export const metadata = {
  title: "Tidy — My lists",
  description: "A simple home for your to-do lists.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
