import { OpusDashboardClient } from "@/components/dashboard/OpusDashboardClient";

export default function DashboardPage() {
  return (
    <OpusDashboardClient
      initialCredits={3}
      userEmail="creator@opusclone.local"
      userName="Creator Studio"
    />
  );
}
