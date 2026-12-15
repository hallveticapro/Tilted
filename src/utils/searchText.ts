export function searchText(text: string) {
  return text.normalize("NFD").replace(/\p{Mark}/gu, "").toLowerCase().replace(/[-\s]+/g, "");
}
