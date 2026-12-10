import { getUserProfile } from "@/app/data/user/get-user-profile";
import { ProfileForm } from "@/components/profile/ProfileForm";

export default async function AdminProfilePage() {
	const user = await getUserProfile();

	return <ProfileForm user={user} />;
}
