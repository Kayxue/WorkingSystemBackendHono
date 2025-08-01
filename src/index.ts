import { Hono } from "hono";
import { cors } from "hono/cors";
import { type Session, sessionMiddleware, CookieStore } from "hono-sessions";
import type { HonoGenericContext, sessionUser } from "./Types/types";
import { argon2Config } from "./config";
import { hash } from "@node-rs/argon2";
import { Glob } from "bun";
import type IRouter from "./Interfaces/IRouter";

const app = new Hono<HonoGenericContext>();

const store = new CookieStore()

app.use("*", cors({ origin: "http://localhost:4321/", credentials: true }));

app.use("*", sessionMiddleware({
  store,
  cookieOptions: { maxAge: 60 * 60 * 24, secure: true },
  expireAfterSeconds: 60 * 60 * 24,
  autoExtendExpiration: true,
  encryptionKey: Bun.env.SESSIONSECRET
}))

app.get("/", (c) => {
  return c.text("Hello World!");
});

app.get("/hashing/:password", async ({ req, text }) => {
  const { password } = req.param();
  return text(await hash(password, argon2Config));
});

for await (const file of new Glob(`${__dirname}/Routes/**/*.ts`).scan({
	absolute: true,
})) {
	const module = await import(file);
	const { path, router }: IRouter = module.default;
	app.route(path, router);
}

export default app;
