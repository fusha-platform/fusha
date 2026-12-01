import type {
  ApplicationStatus,
  MembershipRole,
  MembershipStatus,
  OrganizationType,
} from '../domain/provider-rules';

/** Response shapes of the providers module, matching the Management contract schemas. */
export interface OrganizationView {
  id: string;
  type: OrganizationType;
  name: string;
  description?: string;
  contactEmail?: string;
  contactPhone?: string;
  status: 'Approved' | 'Suspended';
  createdAt: Date;
}

export interface MembershipView {
  id: string;
  organizationId: string;
  userId: string;
  email?: string;
  displayName?: string;
  role: MembershipRole;
  status: MembershipStatus;
  createdAt: Date;
}

export interface MyMembershipView {
  id: string;
  role: MembershipRole;
  status: MembershipStatus;
  organization: {
    id: string;
    type: OrganizationType;
    name: string;
    status: 'Approved' | 'Suspended';
  };
  createdAt: Date;
}

export interface BranchView {
  id: string;
  organizationId: string;
  name: string;
  phoneNumber?: string;
  country: string;
  city: string;
  area?: string;
  addressLine?: string;
  latitude?: number;
  longitude?: number;
  status: 'Active' | 'Inactive' | 'Suspended';
  createdAt: Date;
}

export interface ApplicationReviewView {
  id: string;
  decision: 'Approved' | 'Rejected' | 'ChangesRequested';
  notes?: string;
  createdAt: Date;
}

export interface ProviderApplicationView {
  id: string;
  applicantUserId: string;
  organizationType: OrganizationType;
  name: string;
  description?: string;
  contactEmail?: string;
  contactPhone?: string;
  status: ApplicationStatus;
  organizationId?: string;
  submittedAt?: Date;
  decidedAt?: Date;
  createdAt: Date;
  reviews: ApplicationReviewView[];
}

/** Drops null fields so optional properties are absent rather than null in responses. */
export function compact<T extends Record<string, unknown>>(
  row: T,
): {
  [K in keyof T]: Exclude<T[K], null>;
} {
  return Object.fromEntries(Object.entries(row).filter(([, value]) => value !== null)) as {
    [K in keyof T]: Exclude<T[K], null>;
  };
}
