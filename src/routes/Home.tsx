import { useProfile } from '@/features/profile/useProfile'

/** Placeholder until the dashboard (F4). */
export function Home() {
  const { data: profile } = useProfile()
  return (
    <>
      <h1 className="text-2xl font-semibold">ARCIP</h1>
      <p className="text-neutral-600">
        {profile ? `Welcome, ${profile.first_name}.` : 'Competitive intelligence, on a schedule.'}
      </p>
    </>
  )
}
