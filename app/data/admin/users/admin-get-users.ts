import "server-only";

import { z } from "zod";
import prisma from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import { Division, type UserStatus } from "@/lib/generated/prisma/enums";
import { requireSession } from "@/app/data/auth/require-session";

const adminUserSelect = {
	id: true,
	name: true,
	email: true,
	nim: true,
	division: true,
	status: true,
	role: true,
	createdAt: true,
	image: true,
} as const satisfies Prisma.UserSelect;

type AdminUserRow = Prisma.UserGetPayload<{ select: typeof adminUserSelect }>;

export async function getUsers(
	statusFilter?: UserStatus | "ALL",
	divisionFilter?: Division | "ALL",
	searchQuery?: string,
	page: number = 1,
	limit: number = 10
) {
	const session = await requireSession({ minRole: "MENTOR" });
	const user = session.user;

	const conditions: Prisma.UserWhereInput[] = [];

	// Non-admin (MENTOR) can only view users in their own division
	if (user.role !== "ADMIN") {
		const parsedDivision = z.nativeEnum(Division).safeParse(user.division);
		if (!parsedDivision.success) {
			const emptyUsers: AdminUserRow[] = [];
			return {
				users: emptyUsers,
				metadata: {
					total: 0,
					page,
					limit,
					totalPages: 0,
				},
			};
		}
		conditions.push({ division: parsedDivision.data });
	} else if (divisionFilter && divisionFilter !== "ALL") {
		conditions.push({ division: divisionFilter });
	}

	if (statusFilter && statusFilter !== "ALL") {
		conditions.push({ status: statusFilter });
	}

	if (searchQuery) {
		conditions.push({
			OR: [
				{ name: { contains: searchQuery, mode: "insensitive" } },
				{ email: { contains: searchQuery, mode: "insensitive" } },
				{ nim: { contains: searchQuery, mode: "insensitive" } },
			],
		});
	}

	const whereClause: Prisma.UserWhereInput =
		conditions.length > 0 ? { AND: conditions } : {};

	const [users, total] = await Promise.all([
		prisma.user.findMany({
			where: whereClause,
			orderBy: {
				createdAt: "desc",
			},
			take: limit,
			skip: (page - 1) * limit,
			select: adminUserSelect,
		}),
		prisma.user.count({ where: whereClause }),
	]);

	return {
		users,
		metadata: {
			total,
			page,
			limit,
			totalPages: Math.ceil(total / limit),
		},
	};
}
