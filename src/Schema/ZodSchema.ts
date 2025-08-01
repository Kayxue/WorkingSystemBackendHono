import * as z from "zod";

export const loginSchema = z.object({
	email: z.email(),
	password: z.string(),
});

export const adminRegister = z.object({
	email: z.email("Invalid email format"),
	password: z
		.string()
		.min(8, "Password must be at least 8 characters")
		.regex(/[A-Z]/, "Must contain at least one uppercase letter")
		.regex(/[a-z]/, "Must contain at least one lowercase letter")
		.regex(/[0-9]/, "Must contain at least one number"),
});

export const reviewApplicationSchema = z.object({
	status: z.enum(["approved", "rejected"], {
		message: "必須選擇核准或拒絕",
	}),
	reason: z.string().optional(),
});
