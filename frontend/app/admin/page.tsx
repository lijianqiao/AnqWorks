import type { Metadata } from "next"
import { AdminWorkspace } from "@/components/admin/admin-workspace"

export const metadata: Metadata = {
  title: "单人后台管理",
  robots: {
    index: false,
    follow: false,
  },
}

export default function AdminPage() {
  return <AdminWorkspace />
}
