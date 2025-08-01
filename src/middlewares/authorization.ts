import { createMiddleware } from "hono/factory";
import { type HonoGenericContext, Role } from "../Types/types";

function requireRole(role: Role) {
    return createMiddleware<HonoGenericContext>(async (c, next) => {
        const session = c.get("session");
        if (!session || session.get("role") !== role) {
            return c.text("Forbidden", 403);
        }
        return next();
    });
}

export const requireEmployer = requireRole(Role.EMPLOYER);
export const requireWorker = requireRole(Role.WORKER);
export const requireAdmin = requireRole(Role.ADMIN);

export const requireApprovedEmployer = createMiddleware<HonoGenericContext>(async (c, next) => {
    const session = c.get("session");
    if (!session || session.get("role") !== Role.EMPLOYER) {
        return c.text("Forbidden", 403);
    }
    // const user = c.get("user");
    // if (!user || user.approvalStatus !== "approved") {
    //     return c.text("Employer account not approved", 403);
    // }
    return next();
})