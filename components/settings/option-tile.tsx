import { Radio } from '@base-ui/react/radio';
import { CheckIcon } from 'lucide-react';

/** Radio option shown as a tile with a picture. Use inside a Base UI `RadioGroup`. */
export function OptionTile({ value, label, children }: { value: string; label: string; children: React.ReactNode }) {
  return (
    <Radio.Root
      value={value}
      aria-label={label}
      className="group/tile flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-lg border outline-none transition-colors hover:border-ring focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:border-primary data-checked:ring-1 data-checked:ring-primary data-checked:focus-visible:ring-3"
    >
      {children}
      <span className="flex h-9 items-center justify-between border-t px-3 text-sm font-medium group-data-checked/tile:bg-primary/10">
        {label}
        <Radio.Indicator render={<CheckIcon className="size-4 text-primary" />} />
      </span>
    </Radio.Root>
  );
}
