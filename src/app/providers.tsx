'use client'

import { SessionProvider } from "next-auth/react"
import AnonQuizLinker from "@/components/AnonQuizLinker"

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AnonQuizLinker />
      {children}
    </SessionProvider>
  )
}
