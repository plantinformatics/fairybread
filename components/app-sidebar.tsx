"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { useQueryState } from "nuqs"
import { BookOpen, ChartScatter, Compass, ListFilter, Settings } from "lucide-react"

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
import { useTour } from "@/context/tour-context"
import { searchParams, serializeSearchParams } from "@/config/search-params"

type SidebarNavItem = {
  title: string
  url: string
  icon: LucideIcon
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
  const { startTour } = useTour()
  const [groupBy] = useQueryState("groupBy", searchParams.groupBy)

  // Keeps every current param, so it never drops the crop or filters.
  const explorerHref = serializeSearchParams(`/data-explorer?${currentParams}`, {})

  return (
    <Sidebar variant="sidebar" collapsible='icon'>
      <SidebarHeader className="px-2.5 pt-3.5 group-data-[collapsible=icon]:px-2">
        <Link
          href={explorerHref}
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
              <SidebarMenu className="gap-0.5" data-tour="navigation">
                {items.map((item) => {
                  const isActive = pathname === item.url

                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        tooltip={item.title}
                        className={NAV_BUTTON_CLASS}
                        isActive={isActive}
                        render={
                          <Link
                            href={serializeSearchParams(item.url, { file, subset, groupBy })}
                            aria-current={isActive ? "page" : undefined}
                          />
                        }
                      >
                        <item.icon />
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
              <SidebarMenu className="mt-auto gap-0.5">
                <SidebarMenuItem>
                  <SidebarMenuButton
                    tooltip="Take the tour"
                    className={NAV_BUTTON_CLASS}
                    render={<Link href={explorerHref} onClick={startTour} data-tour="restart" />}
                  >
                    <Compass />
                    <span>Take the tour</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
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