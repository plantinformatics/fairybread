/** Titled card. Its children are `SettingRow`s, separated by lines. */
export function SettingsSection({
  title,
  badge,
  children,
}: {
  title: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-3 flex items-center gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
        {badge}
      </div>
      <div className="divide-y rounded-xl border bg-card">{children}</div>
    </section>
  );
}

/**
 * One setting. A small `control` sits to the right of the label, wider ones go below as `children`.
 * `labelFor` is the id of the control. For a group of controls pass `labelId` and point
 * `aria-labelledby` at it instead.
 */
export function SettingRow({
  label,
  description,
  labelFor,
  labelId,
  control,
  children,
}: {
  label: string;
  description: string;
  labelFor?: string;
  labelId?: string;
  control?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const Label = labelFor ? 'label' : 'h3';

  return (
    <div className="p-5">
      <div className="flex items-center justify-between gap-6">
        <div>
          <Label id={labelId} htmlFor={labelFor} className="block text-sm font-medium">
            {label}
          </Label>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
        {control}
      </div>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
