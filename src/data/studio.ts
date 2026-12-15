export const STUDIO_TAGLINE = 'Flowers & Gift Studio';

export interface StudioLocation {
  name: string;
  /** Short note on when or how this location is used. */
  note?: string;
  /** Weekdays (0 = Sunday) an order can be picked up here; every day when missing. */
  pickupDays?: number[];
}

export const STUDIO_LOCATIONS: StudioLocation[] = [
  { name: 'Ruko Natura Square E.30' },
  { name: 'ITS Surabaya', note: 'Monday–Thursday', pickupDays: [1, 2, 3, 4] },
  { name: 'Waru', note: 'Pick-up point' },
];

export const CONTACT_LINK = {
  href: 'https://linktr.ee/PerennialHaven',
  label: 'linktr.ee/PerennialHaven',
} as const;
