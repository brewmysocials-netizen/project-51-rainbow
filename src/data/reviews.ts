export interface CustomerReview {
  quote: string;
  name: string;
  area: string;
  image: string; // Base path without extension for .webm / .mp4 / -poster.webp
  alt: string;
}

/**
 * TODO: Replace placeholder `name` and `area` values ("TODO") with verified customer names
 * and parlour areas. The UI automatically hides any field that is still "TODO".
 */
export const REVIEWS: CustomerReview[] = [
  {
    quote: 'The kunafa brownie made our catch-up extra special. Warm, rich, and perfect to share with a friend.',
    name: 'TODO',
    area: 'TODO',
    image: '/home/review-1',
    alt: 'Two smiling friends enjoying a kunafa brownie bowl in a 51 Rainbow cup',
  },
  {
    quote: 'A lovely treat to share on a relaxed afternoon. We both found a flavour to love, and we’ll be back.',
    name: 'TODO',
    area: 'TODO',
    image: '/home/review-2',
    alt: 'Senior couple sitting together enjoying faloodas in 51 Rainbow cups',
  },
  {
    quote: 'Our sweet stop after a long day—those scoops hit the spot. A lovely place for a dessert date and a few laughs.',
    name: 'TODO',
    area: 'TODO',
    image: '/home/review-3',
    alt: 'Young couple sharing a cup of rolled mango ice cream from 51 Rainbow',
  },
  {
    quote: 'Great chocolate drinks and even better company. The perfect place to recharge and catch up with friends.',
    name: 'TODO',
    area: 'TODO',
    image: '/home/review-4',
    alt: 'Three smiling friends walking with chocolate chip thickshakes from 51 Rainbow',
  },
  {
    quote: 'The kids loved choosing their own treats. A sweet little family outing with smiles all around.',
    name: 'TODO',
    area: 'TODO',
    image: '/home/review-5',
    alt: 'Mother sharing strawberry and cookies and cream shake bottles with her two children',
  },
  {
    quote: 'Everyone found a favourite at the table. Our whole family left happy and already planning a return.',
    name: 'TODO',
    area: 'TODO',
    image: '/home/review-6',
    alt: 'Multi-generational family smiling together with 51 Rainbow shakes and rolled ice cream',
  },
];
