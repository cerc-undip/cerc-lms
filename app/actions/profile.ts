"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/app/data/auth/require-session";
import prisma from "@/lib/db";
import type { ApiResponse } from "@/lib/types";
import { profileSchema, type ProfileSchemaType } from "@/lib/zodSchemas";

/**
 * Updates the authenticated user's editable profile fields (name, GitHub URL, LinkedIn URL).
 * Email, NIM, and division are intentionally immutable and never updated here.
 */
export async function updateProfile(
	values: ProfileSchemaType
): Promise<ApiResponse> {
	try {
		const session = await requireSession();
		const parsed = profileSchema.safeParse(values);

		if (!parsed.success) {
			return {
				status: "error",
				message: parsed.error.issues[0]?.message || "Invalid profile data",
			};
		}

		const { name, githubUrl, linkedinUrl } = parsed.data;

		await prisma.user.update({
			where: { id: session.user.id },
			data: {
				name,
				githubUrl: githubUrl || null,
				linkedinUrl: linkedinUrl || null,
			},
		});

		revalidatePath("/dashboard/profile");
		revalidatePath("/admin/profile");
		revalidatePath("/dashboard");
		revalidatePath("/admin");

		return {
			status: "success",
			message: "Profile updated successfully",
		};
	} catch {
		return {
			status: "error",
			message: "Failed to update profile",
		};
	}
}
