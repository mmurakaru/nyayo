import settings from "../settings.toml";

export default {
  fetch: () => Response.json(settings),
};
