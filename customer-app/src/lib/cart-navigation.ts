export function restaurantMenuUrl(slug: string | undefined, tableToken?: string | null): string {
  return `/r/${slug ?? ''}${tableToken ? `?table=${tableToken}` : ''}`;
}

export function restaurantCartUrl(slug: string | undefined, tableToken?: string | null): string {
  return `/r/${slug ?? ''}/cart${tableToken ? `?table=${tableToken}` : ''}`;
}

export function emptyCartDestination(slug: string | undefined, tableToken?: string | null): string {
  return restaurantMenuUrl(slug, tableToken);
}
