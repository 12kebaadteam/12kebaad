import { redirect } from 'next/navigation'

export default function InterestsPage() {
  redirect('/quiz?step=2')
}
