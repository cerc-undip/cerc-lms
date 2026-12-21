import { Suspense } from "react";
import { z } from "zod";
import { getUsers } from "@/app/data/admin/users/admin-get-users";
import UserTable from "./_components/UserTable";
import { UserTableSkeleton } from "./_components/UserTableSkeleton";
import { Division, UserStatus } from "@/lib/generated/prisma/enums";
import { Card, CardContent } from "@/components/ui/card";
import {
	parseEnumParam,
	parsePageParam,
	parseSearchParam,
	type SearchParamValue,
} from "@/lib/search-params";

const userStatusSchema = z.nativeEnum(UserStatus);
const divisionSchema = z.nativeEnum(Division);

export const metadata = {
	title: "Users Management | Admin CERC",
};

interface AdminUsersPageProps {
	searchParams: Promise<{
		status?: SearchParamValue;
		division?: SearchParamValue;
		search?: SearchParamValue;
		page?: SearchParamValue;
	}>;
}

export default async function AdminUsersPage(props: AdminUsersPageProps) {
	const searchParams = await props.searchParams;

	const statusFilter = parseEnumParam(
		searchParams.status,
		userStatusSchema,
		"ALL",
	);
	const divisionFilter = parseEnumParam(
		searchParams.division,
		divisionSchema,
		"ALL",
	);
	const searchQuery = parseSearchParam(searchParams.search);
	const page = parsePageParam(searchParams.page);
	const limit = 10;

	const { users, metadata } = await getUsers(
		statusFilter,
		divisionFilter,
		searchQuery,
		page,
		limit
	);

	return (
		<div className="p-4 space-y-4">
			<div className="flex flex-col gap-1">
				<h1 className="text-2xl font-bold tracking-tight">Users Management</h1>
				<p className="text-muted-foreground">
					Manage All User on System (Verification, Assign Role, Assign Status
					and Delete User)
				</p>
			</div>

			<Card>
				<CardContent>
					<Suspense fallback={<UserTableSkeleton />}>
						<UserTable users={users} metadata={metadata} />
					</Suspense>
				</CardContent>
			</Card>
		</div>
	);
}
