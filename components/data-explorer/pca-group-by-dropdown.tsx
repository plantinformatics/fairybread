'use client';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { groupByLabel, groupByOptions } from '@/config/table-and-filter-config';
import { ChevronsUpDown, Group } from 'lucide-react';

export function PcaGroupByDropdown({
  groupBy,
  setGroupBy,
}: {
  groupBy: string;
  setGroupBy: (value: string) => void | Promise<unknown>;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="outline" size="sm" data-tour="group-by">
            <Group className="mr-1 h-4 w-4 shrink-0" />
            <span className="truncate">{groupByLabel(groupBy)}</span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        }
      />
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="font-medium">Group graph by</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={groupBy} onValueChange={(value: string) => void setGroupBy(value)}>
            {groupByOptions.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
