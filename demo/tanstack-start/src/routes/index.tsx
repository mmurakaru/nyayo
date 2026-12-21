import { createFileRoute } from "@tanstack/react-router";
import settings from "../../../settings.toml";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const { name, server } = settings;

  return (
    <main>
      <h1>{name}</h1>
      <output>{`${server.host}:${server.port}`}</output>
    </main>
  );
}
