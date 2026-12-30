export interface MenuLink {
  label: string;
  url: string;
}

/** Pages that stay out of the menus until they have something to show. */
export type HiddenPage =
  "products" | "projects" | "insights" | "privacy" | "about";

/** Menu from the admin area, or the usual pages when it is empty. */
export function chooseMenu(
  menu: readonly MenuLink[],
  usual: readonly MenuLink[],
  has: Record<HiddenPage, boolean>,
): MenuLink[] {
  return (menu.length > 0 ? menu : usual).filter(({ url }) => {
    const page = /^\/[a-z]+\/([a-z]+)\/?$/.exec(url)?.[1];
    return has[page as HiddenPage] !== false;
  });
}
