// Dhaka has a fixed +06:00 offset for storefront campaign dates.
export const dhakaInput = value => new Date(new Date(value).getTime() + 6 * 3600000).toISOString().slice(0, 16);
export const dhakaInstant = input => Date.parse(input + ":00+06:00");

export function campaignState(campaign, now) {
  if (!campaign?.enabled) return "off";
  if (now < Date.parse(campaign.startAt)) return "scheduled";
  if (now >= Date.parse(campaign.endAt)) return "expired";
  return "active";
}
