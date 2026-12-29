import { toast } from 'sonner';

/** Copies IDs to the clipboard, one per line. */
export async function copyIds(ids: string[]): Promise<void> {
  try {
    await navigator.clipboard.writeText(ids.join('\n'));
    toast.success(`Copied ${ids.length.toLocaleString()} ${ids.length === 1 ? 'ID' : 'IDs'}`);
  } catch {
    toast.error("Couldn't copy to the clipboard");
  }
}
