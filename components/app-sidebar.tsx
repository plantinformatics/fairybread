"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { useQueryState } from "nuqs"
import { ChartScatter, ListFilter, Settings } from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import type { LucideIcon } from "lucide-react"
import { usePcaData } from "@/context/pca-data-context"
import { searchParams, serializeSearchParams } from "@/config/search-params"

type SidebarNavItem = {
  title: string
  url: string
  icon: LucideIcon
  inactive?: boolean
  // When false, shared params are NOT carried over to this page's URL.
  // Defaults to true — opt out rather than opt in.
  preserveParams?: boolean
}

const items: SidebarNavItem[] = [
  {
    title: "Data Explorer",
    url: "/data-explorer",
    icon: ChartScatter,
  },
  {
    title: "Custom List",
    url: "/custom-list",
    icon: ListFilter,
  },
  {
    title: "Settings",
    url: "/settings",
    icon: Settings
  },
]

export function AppSidebar() {
  const pathname = usePathname()
  const currentParams = useSearchParams()
  const { file, subset } = usePcaData()
  const [groupBy] = useQueryState("groupBy", searchParams.groupBy)

  return (
    <Sidebar variant="sidebar" collapsible='icon'>
      <SidebarHeader>
        <Link
          href={serializeSearchParams(`/data-explorer?${currentParams}`, {})}
          className="flex items-center gap-2 overflow-hidden rounded-md px-0.5 font-semibold tracking-tight"
        >
          <Image src="/icon.svg" alt="" width={28} height={28} className="size-7 shrink-0" unoptimized />
          <span className="truncate group-data-[collapsible=icon]:sr-only">FairyBread</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="h-full">
          <SidebarGroupContent className="flex h-full flex-col">
            <TooltipProvider delay={150}>
              <SidebarMenu>
                {items.map((item) => {
                  // Default is to preserve shared params; set preserveParams: false
                  // on items (like Settings) that don't need them.
                  const href = item.preserveParams !== false
                    ? serializeSearchParams(item.url, { file, subset, groupBy })
                    : item.url

                  const isActive = pathname === item.url

                  return (
                    <SidebarMenuItem key={item.title}>
                      {item.inactive ? (
                        <SidebarMenuButton disabled tooltip={item.title}>
                          <item.icon />
                          <span>{item.title}</span>
                        </SidebarMenuButton>
                      ) : (
                        <SidebarMenuButton
                          tooltip={item.title}
                          isActive={isActive}
                          render={<Link href={href} aria-current={isActive ? "page" : undefined} />}
                        >
                          <item.icon />
                          <span>{item.title}</span>
                        </SidebarMenuButton>
                      )}
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </TooltipProvider>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}