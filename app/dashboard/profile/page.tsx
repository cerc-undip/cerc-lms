import { getUserProfile } from "@/app/data/user/get-user-profile";
import { ProfileForm } from "@/components/profile/ProfileForm";

export default async function DashboardProfilePage() {
	const user = await getUserProfile();

	return <ProfileForm user={user} />;
}
