export const BADGES = {
  sepuh: {
    name: 'Sepuh Kopi',
    icon: 'workspace_premium',
    color: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  nugas: {
    name: 'Hobi Nugas',
    icon: 'laptop_chromebook',
    color: 'bg-blue-100 text-blue-900 border-blue-300',
  },
  baru: {
    name: 'Warga Baru',
    icon: 'eco',
    color: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  owner: {
    name: 'Owner Kafe',
    icon: 'storefront',
    color: 'bg-purple-100 text-purple-900 border-purple-300',
  },
};

function countNestedComments(comments) {
  if (!Array.isArray(comments)) return 0;
  let count = 0;
  for (const comment of comments) {
    count += 1;
    if (Array.isArray(comment?.replies) && comment.replies.length > 0) {
      count += countNestedComments(comment.replies);
    }
  }
  return count;
}

export function getTotalCommentsCount(input) {
  if (!input) return 0;
  if (Array.isArray(input)) {
    return countNestedComments(input);
  }
  if (Array.isArray(input.comments) && input.comments.length > 0) {
    return countNestedComments(input.comments);
  }
  return Number(input.commentsCount) || 0;
}
