function fallbackDownload(file) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  return 'downloaded';
}

export async function shareOrDownloadFile(file, title) {
  if (
    navigator.share &&
    (!navigator.canShare || navigator.canShare({ files: [file] }))
  ) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (error) {
      if (error.name === 'AbortError') return 'cancelled';
      console.error(error);
    }
  }

  return fallbackDownload(file);
}

export function csvFile(filename, csv) {
  return new File([`\uFEFF${csv}`], filename, {
    type: 'text/csv;charset=utf-8',
  });
}
