/** Minimal Web NFC typing: the API is not part of TypeScript's DOM library. */
interface NdefWriter {
  write(
    message: { records: Array<{ recordType: 'url'; data: string }> },
    options?: { signal?: AbortSignal },
  ): Promise<void>
}

const NdefReader = (window as unknown as { NDEFReader?: new () => NdefWriter }).NDEFReader

/** Only Chrome on Android, over HTTPS, can write chips. */
export const canWriteNfc = NdefReader !== undefined && window.isSecureContext

/** Waits until a chip is brought close and writes the URL on it. */
export async function writeNfcUrl(url: string, signal: AbortSignal): Promise<void> {
  if (!NdefReader) throw new Error('Web NFC is not available')
  await new NdefReader().write({ records: [{ recordType: 'url', data: url }] }, { signal })
}
