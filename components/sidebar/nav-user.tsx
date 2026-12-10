"use client";

import {
	IconDashboard,
	IconDotsVertical,
	IconLogout,
	IconUser,
} from "@tabler/icons-react";

import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar,
} from "@/components/ui/sidebar";
import { authClient } from "@/lib/auth-client";
import Link from "next/link";
import { HomeIcon, Tv2 } from "lucide-react";
import { useSignOut } from "@/hooks/use-signout";
import { UserAvatar } from "@/components/general/UserAvatar";

export function NavUser() {
	const { isMobile } = useSidebar();
	const { data: session, isPending } = authClient.useSession();
	const handleSignOut = useSignOut();

	if (isPending) {
		return null;
	}

	const user = session?.user
		? {
				id: session.user.id,
				name: session.user.name || "",
				email: session.user.email || "",
				image: session.user.image,
				division: (session.user as unknown as { division?: string | null }).division,
			}
		: null;

	const userRole = (session?.user as unknown as { role?: string | null })?.role;
	const profileHref =
		userRole === "ADMIN" || userRole === "MENTOR"
			? "/admin/profile"
			: "/dashboard/profile";

	return (
		<SidebarMenu>
			<SidebarMenuItem>
				<DropdownMenu>
					<DropdownMenuTrigger asChild className="cursor-pointer">
						<SidebarMenuButton
							size="lg"
							className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
						>
							{user && (
								<UserAvatar
									user={user}
									size={32}
									className="rounded-lg"
								/>
							)}
							<div className="grid flex-1 text-left text-sm leading-tight">
								<span className="truncate font-medium">
									{session?.user.name && session.user.name.length > 0
										? session.user.name
										: session?.user.email.split("@")[0]}
								</span>
								<span className="text-muted-foreground truncate text-xs">
									{session?.user.email}
								</span>
							</div>
							<IconDotsVertical className="ml-auto size-4" />
						</SidebarMenuButton>
						</DropdownMenuTrigger>
						<DropdownMenuContent
							className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
							side={isMobile ? "bottom" : "right"}
							align="end"
							sideOffset={4}
						>
							<DropdownMenuLabel className="p-0 font-normal">
								<div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
									{user && (
										<UserAvatar
											user={user}
											size={32}
											className="rounded-lg"
										/>
									)}
									<div className="grid flex-1 text-left text-sm leading-tight">
										<span className="truncate font-medium">
											{session?.user.name && session.user.name.length > 0
												? session.user.name
												: session?.user.email.split("@")[0]}
										</span>
										<span className="text-muted-foreground truncate text-xs">
											{session?.user.email}
										</span>
									</div>
								</div>
							</DropdownMenuLabel>
							<DropdownMenuSeparator />
							<DropdownMenuGroup>
								<DropdownMenuItem asChild>
									<Link href={profileHref}>
										<IconUser />
										Profile
									</Link>
								</DropdownMenuItem>
								<DropdownMenuItem asChild>
									<Link href="/">
										<HomeIcon />
										Homepage
									</Link>
								</DropdownMenuItem>
								<DropdownMenuItem asChild>
									<Link href="/admin">
										<IconDashboard />
										Dashboard
									</Link>
								</DropdownMenuItem>
								<DropdownMenuItem asChild>
									<Link href="/admin/courses">
										<Tv2 />
										Courses
									</Link>
								</DropdownMenuItem>
							</DropdownMenuGroup>
							<DropdownMenuSeparator />
							<DropdownMenuItem
								onClick={handleSignOut}
								className="cursor-pointer"
							>
								<IconLogout />
								Log out
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</SidebarMenuItem>
			</SidebarMenu>
		);
}
