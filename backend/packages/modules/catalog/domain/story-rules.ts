import { CatalogErrors } from './activity-rules';

export type PublicationStatus = 'Draft' | 'Published' | 'Unpublished';
export type StoryAction = 'publish' | 'unpublish';

const NEXT_STATUS: Record<StoryAction, Partial<Record<PublicationStatus, PublicationStatus>>> = {
  publish: { Draft: 'Published', Unpublished: 'Published' },
  unpublish: { Published: 'Unpublished' },
};

export function storyTransition(from: PublicationStatus, action: StoryAction): PublicationStatus {
  const next = NEXT_STATUS[action][from];
  if (!next) throw CatalogErrors.invalidTransition();
  return next;
}

/** A story can go live only with at least one item that is itself Published. */
export function assertStoryReady(items: readonly { status: PublicationStatus }[]): void {
  if (!items.some((item) => item.status === 'Published')) throw CatalogErrors.storyNotReady();
}
