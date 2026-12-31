import { handleRequest } from "./server/router.js";
export default { async fetch(request, env, ctx) { return handleRequest(request, env, ctx); } };
