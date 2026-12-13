import CareerQuizFunnel from '@/components/CareerQuizFunnel'
import { getPlatformStats } from '@/lib/stats'

export const metadata = {
  title: 'Career Quiz — Find Your Top 3 Matches in 60 Seconds | 12kebaad',
  description:
    'Answer 3 quick steps across your academic stream, interests, and work style to discover your Top 3 matched careers after Class 12.',
}

export default async function QuizPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string }>
}) {
  const params = await searchParams
  const parsed = Number(params.step)
  const initialStep =
    parsed === 1 || parsed === 2 || parsed === 3 ? parsed : undefined

  const stats = await getPlatformStats()

  return <CareerQuizFunnel initialStep={initialStep} careersLabel={stats.careersLabel} />
}
