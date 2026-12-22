export function downloadFile(file: File) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export const canShareFile = (file: File) => Boolean(navigator.canShare?.({ files: [file] }));

/** Opens the device's share sheet; downloads the file when that is not possible. */
export async function shareFile(file: File) {
  if (canShareFile(file)) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  downloadFile(file);
}
