export interface CustomerReview {
  quote: string;
  name: string;
  area: string;
  frames: [string, string, string];
  alt: string;
}

/**
 * TODO: Replace placeholder `name` and `area` values ("TODO") with verified customer names
 * and parlour areas. The UI automatically hides any field that is still "TODO".
 */
export const REVIEWS: CustomerReview[] = [
  {
    quote: 'Great chocolate drinks and even better company. The perfect place to recharge and catch up with friends.',
    name: 'TODO',
    area: 'TODO',
    frames: ['/home/review/bf1.webp', '/home/review/bf2.webp', '/home/review/bf3.webp'],
    alt: 'Group of three boys walking with chocolate chip thickshakes from 51 Rainbow',
  },
  {
    quote: 'The kids loved choosing their own treats. A sweet little family outing with smiles all around.',
    name: 'TODO',
    area: 'TODO',
    frames: ['/home/review/cf1.webp', '/home/review/cf2.webp', '/home/review/cf3.webp'],
    alt: 'Mother sharing 51 Rainbow treats with her two smiling kids',
  },
  {
    quote: 'Our sweet stop after a long day—those scoops hit the spot. A lovely place for a dessert date and a few laughs.',
    name: 'TODO',
    area: 'TODO',
    frames: ['/home/review/cp1.webp', '/home/review/cp2.webp', '/home/review/cp3.webp'],
    alt: 'Young couple sharing a dessert from 51 Rainbow',
  },
  {
    quote: 'The kunafa brownie made our catch-up extra special. Warm, rich, and perfect to share with a friend.',
    name: 'TODO',
    area: 'TODO',
    frames: ['/home/review/ff1.webp', '/home/review/ff2.webp', '/home/review/ff3.webp'],
    alt: 'Two smiling female friends enjoying a kunafa brownie bowl in a 51 Rainbow cup',
  },
  {
    quote: 'Everyone found a favourite at the table. Our whole family left happy and already planning a return.',
    name: 'TODO',
    area: 'TODO',
    frames: ['/home/review/fm1.webp', '/home/review/fm2.webp', '/home/review/fm3.webp'],
    alt: 'Full family smiling together with 51 Rainbow shakes and ice cream',
  },
  {
    quote: 'A lovely treat to share on a relaxed afternoon. We both found a flavour to love, and we’ll be back.',
    name: 'TODO',
    area: 'TODO',
    frames: ['/home/review/oc1.webp', '/home/review/oc2.webp', '/home/review/oc3.webp'],
    alt: 'Older couple enjoying faloodas together in 51 Rainbow cups',
  },
];
