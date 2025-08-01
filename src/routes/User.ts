import { Hono } from "hono";
import type { HonoGenericContext } from "../Types/types";
import { zValidator } from "@hono/zod-validator";
import { loginSchema } from "../Schema/ZodSchema";
import { authenticate, authenticated } from "../middlewares/authentication";
import type IRouter from "../Interfaces/IRouter";

const router = new Hono<HonoGenericContext>();

router.post("/login", zValidator("json", loginSchema), authenticate, async (c) => {
    return c.json(c.get("session"));
})

router.get("/profile", authenticated, async (c) => {
    const user = c.get("user");
    return c.json(user);
})

router.get("/logout", async c => {
    const session = c.get("session");
    if (session) {
        session.deleteSession();
    }
    return c.text("Logged out successfully");
})

export default { path: "/user", router } as IRouter