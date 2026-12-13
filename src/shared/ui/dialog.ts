/** Programmatically close the nearest dialog of an element (e.g. a Cancel button). */
export function closeDialogOf(element: HTMLElement | null): void {
  element?.closest('dialog')?.close()
}
