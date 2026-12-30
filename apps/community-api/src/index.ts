/** The Worker: only `/api/*` reaches it (wrangler.jsonc); everything else is the static site. */
import { BASE, handleCommunity, type CommunityEnv } from "./community.js";
import { handleCount, type Env as CountEnv } from "./count.js";

export type Env = CountEnv & CommunityEnv;

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/count") return handleCount(request, env);
    if (pathname.startsWith(`${BASE}/`)) return handleCommunity(request, env);
    if (pathname.startsWith("/api/")) return Promise.resolve(new Response(null, { status: 404 }));
    return env.ASSETS.fetch(request);
  },
};
