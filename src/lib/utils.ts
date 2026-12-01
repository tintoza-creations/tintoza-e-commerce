/**
 * Formats a number into Indian Rupee currency format (e.g. ₹14,999)
 */
export function formatINR(amount: number): string {
  if (isNaN(amount)) return '₹0';
  return `₹${amount.toLocaleString('en-IN')}`;
}

/**
 * Converts a Google Drive share link to a direct displayable thumbnail URL for <img> tags,
 * leaving normal image URLs unchanged.
 */
export function getPreviewImageUrl(url: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch && fileMatch[1]) {
    return `https://drive.google.com/thumbnail?id=${fileMatch[1]}&sz=w1000`;
  }
  const idMatch = trimmed.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?.*[?&]?id=([a-zA-Z0-9_-]+)/);
  if (idMatch && idMatch[1]) {
    return `https://drive.google.com/thumbnail?id=${idMatch[1]}&sz=w1000`;
  }
  return trimmed;
}
