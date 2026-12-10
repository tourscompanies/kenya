import { PageTitle, Panel } from "@/components/dashboard/shell";
import { PasswordForm, ProfileForm } from "@/components/dashboard/account-forms";
import { getSessionProfile } from "@/lib/supabase/server";

export default async function AccountPage() {
  const { user, profile } = await getSessionProfile();
  return (
    <>
      <PageTitle title="Account" text={user?.email} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Your details"><ProfileForm fullName={profile?.full_name ?? ""} phone={profile?.phone ?? ""} /></Panel>
        <Panel title="Password"><PasswordForm /></Panel>
      </div>
    </>
  );
}
