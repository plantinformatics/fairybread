"use client"

import { PanelLeftClose, PanelLeftOpen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { useSidebar } from "@/components/ui/sidebar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

export default function SidebarToggle() {
  const { open, openMobile, isMobile, toggleSidebar } = useSidebar()
  const isExpanded = isMobile ? openMobile : open
  const label = isExpanded ? "Collapse sidebar" : "Expand sidebar"

  return (
    <Tooltip>
      <TooltipTrigger
        delay={150}
        render={
          <Button
            variant="ghostAccent"
            size="icon"
            className="h-8 w-8"
            onClick={toggleSidebar}
            aria-label={label}
            aria-expanded={isExpanded}
          >
            {isExpanded ? <PanelLeftClose /> : <PanelLeftOpen />}
          </Button>
        }
      />
      <TooltipContent side="right">
        {label} <Kbd>⌘/Ctrl B</Kbd>
      </TooltipContent>
    </Tooltip>
  )
}
