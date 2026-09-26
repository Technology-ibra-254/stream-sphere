export const ADMIN_EMAIL = "iblix.app@gmail.com";

export const isDesignatedAdmin = (email?: string | null) =>
  email?.trim().toLowerCase() === ADMIN_EMAIL;