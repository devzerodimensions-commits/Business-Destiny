/** Pages every order depends on. They are ordinary pages in the admin; these IDs give them their own layout and links. */
export const policyIds = ['terms-and-conditions', 'privacy-policy', 'refund-policy'];
/** The policy pages visitors can open, in this order. */
export const policyPages = (pages) =>
  policyIds.flatMap((id) => pages.filter((p) => p.id === id && p.published && !p.trashedAt));
