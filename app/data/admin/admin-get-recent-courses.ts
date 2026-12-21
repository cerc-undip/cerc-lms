import "server-only";

import { z } from "zod";
import prisma from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import { Division } from "@/lib/generated/prisma/enums";
import { requireSession } from "@/app/data/auth/require-session";

const recentCourseSelect = {
	id: true,
	title: true,
	smallDescription: true,
	status: true,
	fileKey: true,
	slug: true,
	division: true,
} as const satisfies Prisma.CourseSelect;

type RecentCourse = Prisma.CourseGetPayload<{
	select: typeof recentCourseSelect;
}>;

export async function adminGetRecentCourses() {
	const { user } = await requireSession({ minRole: "MENTOR" });

	const whereClause: Prisma.CourseWhereInput = {};

	if (user.role !== "ADMIN") {
		const parsedDivision = z.nativeEnum(Division).safeParse(user.division);
		if (!parsedDivision.success) {
			const emptyCourses: RecentCourse[] = [];
			return emptyCourses;
		}
		whereClause.division = parsedDivision.data;
	}

	const data = await prisma.course.findMany({
		where: whereClause,
		orderBy: {
			createdAt: "desc",
		},
		take: 3,
		select: recentCourseSelect,
	});

	return data;
}
