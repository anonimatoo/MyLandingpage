import { authReady, handlers } from "@/auth";
export const GET: typeof handlers.GET = (req) =>
  authReady()
    ? handlers.GET(req)
    : Promise.resolve(
        new Response("Autenticação ainda indisponível.", { status: 503 }),
      );
export const POST: typeof handlers.POST = (req) =>
  authReady()
    ? handlers.POST(req)
    : Promise.resolve(
        new Response("Autenticação ainda indisponível.", { status: 503 }),
      );
