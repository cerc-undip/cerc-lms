import "server-only";

import { requireSession } from "@/app/data/auth/require-session";
import prisma from "@/lib/db";

/**
 * Fetches the authenticated user's profile fields for the profile page.
 */
export async function getUserProfile() {
	const session = await requireSession();

	return prisma.user.findUniqueOrThrow({
		where: { id: session.user.id },
		select: {
			id: true,
			name: true,
			email: true,
			image: true,
			role: true,
			division: true,
			nim: true,
			generation: true,
			totalPoints: true,
			githubUrl: true,
			linkedinUrl: true,
		},
	});
}

export type UserProfileData = Awaited<ReturnType<typeof getUserProfile>>;
