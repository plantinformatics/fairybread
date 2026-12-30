'use client';

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ChevronDown, Layers, Sprout } from "lucide-react"
import DatasetCitations from "@/components/dataset-citations"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ALL_ACCESSIONS_SUBSET, PCAFileInfo, getDatasetInfo, getSubsetNames } from "@/config/pca-location-config";
import { serializeSearchParams } from "@/config/search-params";
import { useSidebar } from "@/components/ui/sidebar";
import { usePcaData } from "@/context/pca-data-context";

export default function BreadCrumbNav() {
  // The FairyBread link keeps every current param, so it never drops the crop or filters.
  const currentParams = useSearchParams();
  // The open sidebar already shows the name next to the logo.
  const { open: isSidebarOpen } = useSidebar();
  const cropOptions = Array.from(PCAFileInfo.keys());
  // Reads/writes go through the shared context so that switching crop here
  // resets the subset selection everywhere (see `setFile` in the provider).
  const {
    file: selectedCrop,
    setFile: setSelectedCrop,
    subset: selectedSubset,
    setSubset: setSelectedSubset,
  } = usePcaData();
  const subsetOptions = getSubsetNames(selectedCrop ?? "Wheat");
  const selectedFileInfo = getDatasetInfo(selectedCrop ?? "Wheat", selectedSubset ?? ALL_ACCESSIONS_SUBSET)
    ?? getDatasetInfo("Wheat", ALL_ACCESSIONS_SUBSET);

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {!isSidebarOpen && (
          <>
            <BreadcrumbItem>
              <BreadcrumbLink
                render={<Link href={serializeSearchParams(`/data-explorer?${currentParams}`, {})} />}
                className="text-foreground font-semibold tracking-tight text-base"
              >
                FairyBread
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
          </>
        )}
        <BreadcrumbItem>
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center" data-tour="dataset">
              <span className="inline-flex h-8 min-w-30 items-center gap-1.5 rounded-md border bg-background px-2 text-sm shadow-xs hover:bg-muted/60">
                <Sprout className="size-3.5 text-muted-foreground" />
                <span className="flex-1 text-left font-medium text-foreground">
                  {selectedCrop || "Select crop"}
                </span>
                <ChevronDown className="size-3.5 shrink-0" />
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {cropOptions.map((crop) => (
                <DropdownMenuItem
                  key={crop}
                  onClick={() => {
                    void setSelectedCrop(crop);
                  }}
                >
                  {crop}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center" data-tour="dataset">
              <span className="inline-flex h-8 min-w-30 items-center gap-1.5 rounded-md border bg-background px-2 text-sm shadow-xs hover:bg-muted/60">
                <Layers className="size-3.5 text-muted-foreground" />
                <span className="flex-1 text-left font-medium text-foreground">
                  {selectedSubset || ALL_ACCESSIONS_SUBSET}
                </span>
                <ChevronDown className="size-3.5 shrink-0" />
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {subsetOptions.map((subset) => (
                <DropdownMenuItem
                  key={subset}
                  onClick={() => {
                    void setSelectedSubset(subset);
                  }}
                >
                  {subset}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </BreadcrumbItem>
        <BreadcrumbItem>
          <DatasetCitations
            citations={selectedFileInfo?.citations ?? []}
            className="max-w-[30vw] text-foreground"
          />
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}