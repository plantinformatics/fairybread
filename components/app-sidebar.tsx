"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { useQueryState } from "nuqs"
import { BookOpen, ChartScatter, ListFilter, Settings } from "lucide-react"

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

// Roomier than the default menu button. Collapsed sizing in ui/sidebar still wins.
const NAV_BUTTON_CLASS = "h-9 gap-2.5 rounded-lg px-2.5"

const DOCS_URL = "https://docs.plantinformatics.io/Fairybread/"

export function AppSidebar() {
  const pathname = usePathname()
  const currentParams = useSearchParams()
  const { file, subset } = usePcaData()
  const [groupBy] = useQueryState("groupBy", searchParams.groupBy)

  return (
    <Sidebar variant="sidebar" collapsible='icon'>
      <SidebarHeader className="px-2.5 pt-3.5 group-data-[collapsible=icon]:px-2">
        <Link
          href={serializeSearchParams(`/data-explorer?${currentParams}`, {})}
          className="flex items-center gap-2.5 overflow-hidden rounded-md px-1.5 group-data-[collapsible=icon]:px-0.5 font-semibold tracking-tight"
        >
          <Image src="/icon.svg" alt="" width={28} height={28} className="size-7 shrink-0" unoptimized />
          <span className="truncate group-data-[collapsible=icon]:sr-only">FairyBread</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="h-full px-2.5 group-data-[collapsible=icon]:px-2">
          <SidebarGroupContent className="flex h-full flex-col">
            <TooltipProvider delay={150}>
              <SidebarMenu className="gap-0.5">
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
                        <SidebarMenuButton disabled tooltip={item.title} className={NAV_BUTTON_CLASS}>
                          <item.icon />
                          <span>{item.title}</span>
                        </SidebarMenuButton>
                      ) : (
                        <SidebarMenuButton
                          tooltip={item.title}
                          className={NAV_BUTTON_CLASS}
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
              <SidebarMenu className="mt-auto">
                <SidebarMenuItem>
                  <SidebarMenuButton
                    tooltip="Documentation"
                    className={NAV_BUTTON_CLASS}
                    render={<a href={DOCS_URL} target="_blank" rel="noopener noreferrer" />}
                  >
                    <BookOpen />
                    <span>
                      Documentation
                      <span className="sr-only"> (opens in a new tab)</span>
                    </span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </TooltipProvider>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}