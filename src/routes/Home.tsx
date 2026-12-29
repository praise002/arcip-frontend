import { PageHeader } from '@/components/PageHeader'
import { Onboarding } from '@/features/profile/Onboarding'
import { UsageMeter } from '@/features/profile/UsageMeter'
import { useProfile } from '@/features/profile/useProfile'

/** Placeholder until the dashboard (F4): greeting, getting started and plan usage. */
export function Home() {
  const { data: profile } = useProfile()
  return (
    <>
      <PageHeader
        title="ARCIP"
        intro={
          profile ? `Welcome, ${profile.first_name}.` : 'Competitive intelligence, on a schedule.'
        }
      />
      <div className="grid gap-4">
        <Onboarding />
        <UsageMeter />
      </div>
    </>
  )
}
