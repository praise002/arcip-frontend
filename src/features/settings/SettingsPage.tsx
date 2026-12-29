import { PageHeader } from '@/components/PageHeader'
import { QueryBoundary } from '@/components/QueryBoundary'
import { useProfile } from '@/features/profile/useProfile'
import { DataSection } from '@/features/settings/DataSection'
import { ProfileSection } from '@/features/settings/ProfileSection'
import { ScheduleSection } from '@/features/settings/ScheduleSection'
import { SecuritySection } from '@/features/settings/SecuritySection'

export function SettingsPage() {
  const profile = useProfile()
  return (
    <>
      <PageHeader title="Settings" intro="Your profile, schedule, password and data." />
      <div className="grid gap-4">
        <QueryBoundary query={profile} label="Loading your profile…">
          {(data) => <ProfileSection profile={data} />}
        </QueryBoundary>
        <ScheduleSection />
        <SecuritySection />
        <DataSection />
      </div>
    </>
  )
}
