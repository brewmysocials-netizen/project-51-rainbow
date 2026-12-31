export type GallerySize = "small" | "medium" | "large";

export interface GalleryImage {
  id: string;
  image: string;
  alt: string;
  size: GallerySize;
  row: "1" | "2" | "3";
}

export const GALLERY_IMAGES: GalleryImage[] = [
  {"id":"gallery-01","image":"/gallary/DSC05293-640x480.webp","alt":"A Rainbow dessert served at the shop","size":"small","row":"1"},
  {"id":"gallery-02","image":"/gallary/RAJ_9247-640x480.webp","alt":"The colorful 51 Rainbow storefront","size":"large","row":"1"},
  {"id":"gallery-03","image":"/gallary/assorted-rainbow-ice-cream-scoops-fresh-toppings.webp","alt":"Assorted ice cream scoops with fresh toppings","size":"large","row":"1"},
  {"id":"gallery-04","image":"/gallary/51-rainbow-creamz-premium-ice-cream-parfait-collection.webp","alt":"The Rainbow Creamz premium parfait collection","size":"medium","row":"1"},
  {"id":"gallery-05","image":"/gallary/51falooda.webp","alt":"A 51 Rainbow falooda","size":"medium","row":"2"},
  {"id":"gallery-06","image":"/gallary/51-rainbow-earth-shake-milkshake-natural-drink-banner.webp","alt":"A Rainbow milkshake","size":"large","row":"2"},
  {"id":"gallery-07","image":"/gallary/51-rainbow-ice-cream-serving-happiness-fresh-live.webp","alt":"Freshly prepared Rainbow ice cream","size":"large","row":"2"},
  {"id":"gallery-08","image":"/gallary/51scoop.webp","alt":"A scoop of 51 Rainbow ice cream","size":"small","row":"2"},
  {"id":"gallery-09","image":"/gallary/51thickshake.webp","alt":"A 51 Rainbow thickshake","size":"small","row":"3"},
  {"id":"gallery-10","image":"/gallary/51-rainbow-ice-cream-menu-highlights-desserts.webp","alt":"Highlights from the 51 Rainbow dessert menu","size":"large","row":"3"},
  {"id":"gallery-11","image":"/gallary/RAJ_9321-640x480.webp","alt":"A sweet moment at 51 Rainbow","size":"large","row":"3"},
  {"id":"gallery-12","image":"/gallary/51-rainbow-ice-cream-shop-front-colorful-decor.webp","alt":"Colorful decor at a 51 Rainbow shop","size":"medium","row":"3"},
];
