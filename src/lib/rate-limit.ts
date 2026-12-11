// The database refuses actions that come too fast (see the rate limit
// triggers in the migrations) with error code P0429. These helpers spot
// that error so we can show a friendly message instead of "failed".

export const RATE_LIMIT_CODE = "P0429";

export function isRateLimited(error: { code?: string } | null | undefined): boolean {
  return error?.code === RATE_LIMIT_CODE;
}

export const RATE_LIMIT_MESSAGES = {
  stories: "You've started a lot of stories in a short time. Take a breath and try again in a while.",
  comments: "You're commenting very fast. Wait a few minutes, then try again.",
  reports: "You've sent a lot of reports this hour. Please try again later.",
  likes: "Easy there, you've liked a lot of stories this hour. Try again later.",
  follows: "You've followed a lot of people this hour. Try again later.",
} as const;
