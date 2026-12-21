import type { PropsWithChildren } from "react";
import settings from "../../settings.toml";

export const metadata = { title: settings.name };

export default function Layout({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
