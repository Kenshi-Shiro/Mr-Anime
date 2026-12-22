import { auth } from "@/lib/auth";
import { ProfileSettings } from "@/components/profile-settings";

export const dynamic = "force-dynamic";

export default async function ProfileSettingsPage() {
  const session = await auth().catch(() => null);
  if (!session?.user) return null;
  return (
    <div>
      <h2 className="section-title">Settings</h2>
      <ProfileSettings />
    </div>
  );
}
