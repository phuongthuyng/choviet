import type { User } from '@choviet/contracts';

// Only decides what to show. The API checks the role again on every request.
export function canReviewShops(user: User): boolean {
  return user.platformRole === 'admin' || user.platformRole === 'moderator';
}
