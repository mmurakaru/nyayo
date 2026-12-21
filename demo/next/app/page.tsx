import settings from "../../settings.toml";
import { ServerAddress } from "./server-address";

export default function Home() {
  return (
    <main>
      <h1>{settings.name}</h1>
      <ServerAddress />
    </main>
  );
}
