import { Hono } from "hono";
import type IRouter from "../Interfaces/IRouter";
import { Role, type HonoGenericContext } from "../Types/types";
import { zValidator } from "@hono/zod-validator";
import { adminRegister, loginSchema } from "../Schema/ZodSchema";
import { hash } from "@node-rs/argon2";
import dbClient from "../Client/DrizzleClient";
import { admins, employers } from "../Schema/DatabaseSchema";
import { argon2Config } from "../config";
import { authenticated } from "../middlewares/authentication";
import { eq } from "drizzle-orm";
import { UserCache } from "../Client/Cache";
import { emailClient } from "../Client/EmailClient";
import NotificationHelper from "../Utils/NotificationHelper";
import { requireAdmin } from "../middlewares/authorization";

const router = new Hono<HonoGenericContext>();

router.post("/register", zValidator("json", adminRegister), async (c) => {
	const { email, password } = c.req.valid("json");
	const hashedPassword = await hash(password, argon2Config);
	const newAdmin = await dbClient
		.insert(admins)
		.values({ email, password: hashedPassword })
		.returning();
	return c.json(newAdmin[0]);
});

router.get("/pendingEmployer", authenticated, requireAdmin, async (c) => {
	const pendingEmployers = await dbClient.query.employers.findMany({
		where: eq(employers.approvalStatus, "pending"),
	});
	return c.json(pendingEmployers);
});

router.patch(
	"/approveEmployer/:id",
	authenticated,
	requireAdmin,
	async (c) => {
		const { id } = c.req.param();
		const employerFound = await dbClient.query.employers.findFirst({
			where: eq(employers.employerId, id),
		});
		if (!employerFound) {
            return c.text("Employer not found", 404);
		}
		if (employerFound.approvalStatus !== "pending") {
            return c.text("Employer is not pending approval", 400);
		}
		const updatedEmployer = await dbClient
			.update(employers)
			.set({ approvalStatus: "approved" })
			.where(eq(employers.employerId, id))
			.returning();

		// 發送審核通過通知
		await NotificationHelper.notifyAccountApproved(
			employerFound.employerId,
			employerFound.employerName
		);

		// TODO: Fill in email details
		await emailClient.sendMail({
			from: "",
			to: employerFound.email,
			subject: "",
			text: ""
		})

		await UserCache.clearUserProfile(employerFound.employerId, Role.EMPLOYER);
		return c.json(updatedEmployer[0]);
	},
);

export default { path: "/admin", router } as IRouter;
