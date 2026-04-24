"use client"

import { cn } from "@/lib/utils"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  FolderKanban,
  FileText,
  CheckSquare,
  PenSquare,
  MessageSquare,
  Settings,
} from "lucide-react"

const navigation = [
  {
    name: "Dashboard",
    href: "/app/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Projects",
    href: "/app/projects",
    icon: FolderKanban,
  },
  {
    name: "RFPs",
    href: "/app/rfps",
    icon: FileText,
  },
  {
    name: "Compliance Matrix",
    href: "/app/compliance-matrix",
    icon: CheckSquare,
  },
  {
    name: "Drafts",
    href: "/app/drafts",
    icon: PenSquare,
  },
  {
    name: "Reviews",
    href: "/app/reviews",
    icon: MessageSquare,
  },
  {
    name: "Settings",
    href: "/app/settings",
    icon: Settings,
  },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <div className="flex h-screen flex-col border-r bg-background">
      <div className="flex h-14 items-center border-b px-4">
        <Link
          href="/app/dashboard"
          className="flex items-center gap-2 font-semibold text-lg"
        >
          <span className="rounded-md bg-primary/10 p-1">
            <FileText className="h-5 w-5 text-primary" />
          </span>
          <span>RFP Copilot</span>
        </Link>
      </div>
      <div className="flex-1 overflow-auto py-2">
        <nav className="grid items-start px-2 text-sm font-medium">
          {navigation.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-muted-foreground hover:text-foreground transition-colors",
                  isActive ? "bg-accent text-foreground" : "hover:bg-accent/50"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.name}
              </Link>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
