"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
	IconBrandGithub,
	IconBrandLinkedin,
	IconExternalLink,
	IconLock,
} from "@tabler/icons-react";
import { Loader2, Save } from "lucide-react";

import { updateProfile } from "@/app/actions/profile";
import type { UserProfileData } from "@/app/data/user/get-user-profile";
import { UserAvatar } from "@/components/general/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Form,
	FormControl,
	FormDescription,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { authClient } from "@/lib/auth-client";
import { profileSchema, type ProfileSchemaType } from "@/lib/zodSchemas";

interface ProfileFormProps {
	user: UserProfileData;
}

const divisionLabels: Record<string, string> = {
	SOFTWARE: "Software",
	EMBEDDED: "Embedded",
	MULTIMEDIA: "Multimedia",
	NETWORKING: "Networking",
};

export function ProfileForm({ user }: ProfileFormProps) {
	const router = useRouter();
	const { refetch: refetchSession } = authClient.useSession();
	const [isPending, startTransition] = useTransition();

	const form = useForm<ProfileSchemaType>({
		resolver: zodResolver(profileSchema),
		defaultValues: {
			name: user.name ?? "",
			githubUrl: user.githubUrl ?? "",
			linkedinUrl: user.linkedinUrl ?? "",
		},
	});

	const watchedGithub = form.watch("githubUrl");
	const watchedLinkedin = form.watch("linkedinUrl");

	function onSubmit(values: ProfileSchemaType) {
		startTransition(async () => {
			const res = await updateProfile(values);
			if (res.status === "success") {
				toast.success(res.message);
				await refetchSession();
				router.refresh();
			} else {
				toast.error(res.message);
			}
		});
	}

	const divisionDisplay = user.division
		? divisionLabels[user.division] ?? user.division
		: "Not assigned";

	return (
		<div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
			<div>
				<h1 className="text-2xl font-bold tracking-tight">Profile</h1>
				<p className="text-muted-foreground text-sm">
					Manage your display name and social profile links.
				</p>
			</div>

			<Card>
				<CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
					<div className="flex items-center gap-4">
						<UserAvatar user={user} size={64} className="rounded-xl" />
						<div className="space-y-1">
							<div className="flex flex-wrap items-center gap-2">
								<h2 className="text-lg font-semibold leading-none">
									{user.name || user.email}
								</h2>
								<Badge variant="secondary">{user.role}</Badge>
								{user.division && (
									<Badge variant="outline">{divisionDisplay}</Badge>
								)}
							</div>
							<p className="text-muted-foreground text-sm">{user.email}</p>
							<div className="text-muted-foreground flex flex-wrap gap-3 text-xs">
								{user.nim && <span>NIM: {user.nim}</span>}
								{user.generation && <span>Gen {user.generation}</span>}
								<span>{user.totalPoints} pts</span>
							</div>
						</div>
					</div>

					{(user.githubUrl || user.linkedinUrl) && (
						<div className="flex items-center gap-2">
							{user.githubUrl && (
								<Button variant="outline" size="sm" asChild>
									<a
										href={user.githubUrl}
										target="_blank"
										rel="noopener noreferrer"
									>
										<IconBrandGithub className="size-4" />
										GitHub
									</a>
								</Button>
							)}
							{user.linkedinUrl && (
								<Button variant="outline" size="sm" asChild>
									<a
										href={user.linkedinUrl}
										target="_blank"
										rel="noopener noreferrer"
									>
										<IconBrandLinkedin className="size-4" />
										LinkedIn
									</a>
								</Button>
							)}
						</div>
					)}
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Edit Profile</CardTitle>
					<CardDescription>
						Only your name and social links can be updated. Email, NIM, and
						division are locked by the administrator.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<Form {...form}>
						<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
							<div className="space-y-4">
								<FormField
									control={form.control}
									name="name"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Full Name</FormLabel>
											<FormControl>
												<Input
													placeholder="Enter your full name"
													disabled={isPending}
													{...field}
												/>
											</FormControl>
											<FormMessage />
										</FormItem>
									)}
								/>

								<div className="grid gap-4 sm:grid-cols-2">
									<div className="space-y-2">
										<Label
											htmlFor="profile-email"
											className="flex items-center gap-1.5"
										>
											Email
											<IconLock className="text-muted-foreground size-3.5" />
										</Label>
										<Input
											id="profile-email"
											value={user.email}
											disabled
											readOnly
											className="bg-muted/50"
										/>
										<p className="text-muted-foreground text-xs">
											Email cannot be changed.
										</p>
									</div>

									<div className="space-y-2">
										<Label
											htmlFor="profile-nim"
											className="flex items-center gap-1.5"
										>
											NIM
											<IconLock className="text-muted-foreground size-3.5" />
										</Label>
										<Input
											id="profile-nim"
											value={user.nim ?? "-"}
											disabled
											readOnly
											className="bg-muted/50"
										/>
										<p className="text-muted-foreground text-xs">
											NIM cannot be changed.
										</p>
									</div>
								</div>

								<div className="space-y-2">
									<Label
										htmlFor="profile-division"
										className="flex items-center gap-1.5"
									>
										Division
										<IconLock className="text-muted-foreground size-3.5" />
									</Label>
									<Input
										id="profile-division"
										value={divisionDisplay}
										disabled
										readOnly
										className="bg-muted/50"
									/>
									<p className="text-muted-foreground text-xs">
										Division cannot be changed.
									</p>
								</div>
							</div>

							<Separator />

							<div className="space-y-4">
								<div>
									<h3 className="text-base font-medium">Social Links</h3>
									<p className="text-muted-foreground text-sm">
										Add your GitHub and LinkedIn profile URLs.
									</p>
								</div>

								<FormField
									control={form.control}
									name="githubUrl"
									render={({ field }) => (
										<FormItem>
											<FormLabel className="flex items-center gap-1.5">
												<IconBrandGithub className="size-4" />
												GitHub Profile
											</FormLabel>
											<div className="flex gap-2">
												<FormControl>
													<Input
														type="url"
														placeholder="https://github.com/username"
														disabled={isPending}
														{...field}
													/>
												</FormControl>
												{watchedGithub && (
													<Button
														type="button"
														variant="outline"
														size="icon"
														asChild
														title="Open GitHub profile"
													>
														<a
															href={watchedGithub}
															target="_blank"
															rel="noopener noreferrer"
														>
															<IconExternalLink className="size-4" />
														</a>
													</Button>
												)}
											</div>
											<FormDescription>
												Link to your GitHub account (e.g.
												https://github.com/username).
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>

								<FormField
									control={form.control}
									name="linkedinUrl"
									render={({ field }) => (
										<FormItem>
											<FormLabel className="flex items-center gap-1.5">
												<IconBrandLinkedin className="size-4" />
												LinkedIn Profile
											</FormLabel>
											<div className="flex gap-2">
												<FormControl>
													<Input
														type="url"
														placeholder="https://linkedin.com/in/username"
														disabled={isPending}
														{...field}
													/>
												</FormControl>
												{watchedLinkedin && (
													<Button
														type="button"
														variant="outline"
														size="icon"
														asChild
														title="Open LinkedIn profile"
													>
														<a
															href={watchedLinkedin}
															target="_blank"
															rel="noopener noreferrer"
														>
															<IconExternalLink className="size-4" />
														</a>
													</Button>
												)}
											</div>
											<FormDescription>
												Link to your LinkedIn profile (e.g.
												https://linkedin.com/in/username).
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>
							</div>

							<div className="flex justify-end">
								<Button type="submit" disabled={isPending}>
									{isPending ? (
										<>
											<Loader2 className="size-4 animate-spin" />
											Saving...
										</>
									) : (
										<>
											<Save className="size-4" />
											Save Changes
										</>
									)}
								</Button>
							</div>
						</form>
					</Form>
				</CardContent>
			</Card>
		</div>
	);
}
