// The fragrance wall: one photograph of every fragrance in its own lit niche, and a close-up of each niche.
//
// Geometry is measured on the photographs, as fractions of each image:
//   niche: [x, y, w, h] of the niche opening (the hover and click target)
//   reach: how far down its light is felt, so the glow takes in the reflection in the water
//   crop:  [x, y, w, h] of the wall that each close-up IS. The close-up is that exact piece of the wall,
//          so the camera move lands on it with no change of size or depth.
export const WALL = {
  src: "/images/wall/wall.webp",
  iw: 1376,
  ih: 768,
  niche: [
    [0.0727, 0.1198, 0.1584, 0.514],
    [0.3081, 0.1198, 0.157, 0.514],
    [0.5429, 0.1198, 0.157, 0.514],
    [0.7776, 0.1198, 0.1577, 0.514],
  ],
  reach: [0.96, 0.96, 0.96, 0.96],
};

export const DETAIL = {
  iw: 1376,
  ih: 768,
  // In wall order, one per niche. thumb is the bottle that flies to the bag.
  items: [
    { src: "/images/wall/detail-1.webp", thumb: "/images/wall/thumb-1.webp", crop: [-0.073, 0.25, 0.45, 0.45] },
    { src: "/images/wall/detail-2.webp", thumb: "/images/wall/thumb-2.webp", crop: [0.1616, 0.25, 0.45, 0.45] },
    { src: "/images/wall/detail-3.webp", thumb: "/images/wall/thumb-3.webp", crop: [0.3964, 0.25, 0.45, 0.45] },
    { src: "/images/wall/detail-4.webp", thumb: "/images/wall/thumb-4.webp", crop: [0.6315, 0.25, 0.45, 0.45] },
  ],
};

// Which product sits in which niche, left to right, and the light colour that accents its copy.
export const NICHE_PRODUCTS = [
  { slug: "locken", accent: "#d9a45e" },
  { slug: "vers", accent: "#e8946a" },
  { slug: "fresca", accent: "#e39aa4" },
  { slug: "discovery-set", accent: "#d8c3a5" },
];

// The fusion (public/fusion): every note of a perfume flies in and pours into the bottle, drawn in 3D over
// the photograph of its own niche. p is the fusion's perfume index (0 Vers, 1 Locken, 2 Fresca). bottle is
// [centre x, floor y, height] of the bottle on WALL, so the camera can bring it to exactly where the fusion
// draws it. A niche without an entry (the Discovery Set) opens on its close-up instead.
export const FUSION = [
  { p: 1, bottle: [0.1649, 0.6361, 0.2678] },
  { p: 0, bottle: [0.3923, 0.6332, 0.2508] },
  { p: 2, bottle: [0.6188, 0.6344, 0.2449], tall: 1.05 },
  null,
];

// Phones get a tall version of the same photograph: the wall, untouched and still in one row, with more
// stone above it and more water below (outpainted), so it fills a phone screen the way the wide wall fills a
// desktop. The wall sits 700px down a 2464px-tall image, so its geometry is WALL's, moved and scaled to match.
export const WALL_MOBILE = {
  src: "/images/wall/wall-mobile.webp",
  iw: 1376,
  ih: 2464,
  niche: [
    [0.0727, 0.3214, 0.1584, 0.1602],
    [0.3081, 0.3214, 0.157, 0.1602],
    [0.5429, 0.3214, 0.157, 0.1602],
    [0.7776, 0.3214, 0.1577, 0.1602],
  ],
  reach: [0.5833, 0.5833, 0.5833, 0.5833],
  crop: [
    [-0.073, 0.362, 0.45, 0.1403],
    [0.1616, 0.362, 0.45, 0.1403],
    [0.3964, 0.362, 0.45, 0.1403],
    [0.6315, 0.362, 0.45, 0.1403],
  ],
  bottle: [
    [0.1649, 0.4824, 0.0835],
    [0.3923, 0.4815, 0.0782],
    [0.6188, 0.4818, 0.0763],
    null,
  ],
};

// The geometry in use: the portrait wall on phones, the wide one everywhere else.
export function wallFor(mobile) {
  if (mobile && WALL_MOBILE.niche.length) return WALL_MOBILE;
  return {
    ...WALL,
    crop: DETAIL.items.map((d) => d.crop),
    bottle: FUSION.map((f) => f?.bottle),
  };
}
