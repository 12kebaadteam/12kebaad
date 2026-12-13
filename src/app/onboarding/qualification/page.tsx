import CareerQuizFunnel from '@/components/CareerQuizFunnel'
import { getPlatformStats } from '@/lib/stats'

export default async function QualificationPage() {
  const stats = await getPlatformStats()
  return <CareerQuizFunnel initialStep={1} careersLabel={stats.careersLabel} />
}
