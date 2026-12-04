"use client"

import Link from "next/link"
import { useAccount } from "@/components/account-provider"

export function AdminEntry() {
  const { account } = useAccount()
  if (!account?.admin) return null
  return (
    <div className="border-t border-white/8 px-5 py-6 text-center">
      <Link href="/admin" className="admin-entry">
        Admin
      </Link>
    </div>
  )
}
