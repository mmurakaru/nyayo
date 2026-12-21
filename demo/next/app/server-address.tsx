"use client";

import settings from "../../settings.toml";

export function ServerAddress() {
  const { host, port } = settings.server;

  return <output>{`${host}:${port}`}</output>;
}
