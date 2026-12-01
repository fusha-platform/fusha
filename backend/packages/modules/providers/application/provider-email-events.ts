/** Outbox event types for provider email (D-A7 outbox). Payloads hold no secrets. */
export const ProviderEmailEvents = {
  /** `{ to, decision, organizationName, notes? }` */
  applicationDecided: 'providers.email.application_decided',
  /** `{ to, organizationName, role }` */
  membershipInvited: 'providers.email.membership_invited',
} as const;
