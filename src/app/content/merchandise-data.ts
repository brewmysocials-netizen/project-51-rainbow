export type MerchandiseCategory =
  | "Apparel"
  | "Bags"
  | "Drinkware"
  | "Stationery"
  | "Accessories"
  | "Gifts";

export interface MerchandiseItem {
  id: number;
  name: string;
  price: string;
  priceValue: number;
  isStartingPrice?: boolean;
  image: string;
  category: MerchandiseCategory;
}

export const merchandiseItems: MerchandiseItem[] = [
  { id: 1, name: "Baseball Cap", price: "₹499", priceValue: 499, image: "/merchandise/m1.webp", category: "Apparel" },
  { id: 2, name: "Branded T-Shirt", price: "₹699", priceValue: 699, image: "/merchandise/m2.webp", category: "Apparel" },
  { id: 3, name: "Branded Apron", price: "₹799", priceValue: 799, image: "/merchandise/m3.webp", category: "Apparel" },
  { id: 4, name: "Canvas Tote Bag – Design 1", price: "₹399", priceValue: 399, image: "/merchandise/m4.webp", category: "Bags" },
  { id: 5, name: "Canvas Tote Bag – Design 2", price: "₹449", priceValue: 449, image: "/merchandise/m5.webp", category: "Bags" },
  { id: 6, name: "Insulated Travel Tumbler", price: "₹899", priceValue: 899, image: "/merchandise/m6.webp", category: "Drinkware" },
  { id: 7, name: "Ceramic Coffee Mug", price: "₹349", priceValue: 349, image: "/merchandise/m7.webp", category: "Drinkware" },
  { id: 8, name: "Spiral Notebook", price: "₹299", priceValue: 299, image: "/merchandise/m8.webp", category: "Stationery" },
  { id: 9, name: "Logo Keychain", price: "₹199", priceValue: 199, image: "/merchandise/m9.webp", category: "Accessories" },
  { id: 10, name: "Acrylic ID Card Holder", price: "₹149", priceValue: 149, image: "/merchandise/m10.webp", category: "Accessories" },
  { id: 11, name: "Branded Lanyard", price: "₹199", priceValue: 199, image: "/merchandise/m11.webp", category: "Accessories" },
  { id: 12, name: "Gift Card", price: "₹500 onwards*", priceValue: 500, isStartingPrice: true, image: "/merchandise/m12.webp", category: "Gifts" },
  { id: 13, name: "Card Holder / Wallet", price: "₹299", priceValue: 299, image: "/merchandise/m13.webp", category: "Accessories" },
  { id: 14, name: "Branded Folded Blanket", price: "₹999", priceValue: 999, image: "/merchandise/m14.webp", category: "Gifts" },
  { id: 15, name: "Branded Gift Box", price: "₹299", priceValue: 299, image: "/merchandise/m15.webp", category: "Gifts" },
  { id: 16, name: "Drawstring Backpack", price: "₹499", priceValue: 499, image: "/merchandise/m16.webp", category: "Bags" },
  { id: 17, name: "Wrist Strap / Key Fob", price: "₹199", priceValue: 199, image: "/merchandise/m17.webp", category: "Accessories" },
  { id: 18, name: "Logo Sticker", price: "₹49", priceValue: 49, image: "/merchandise/m18.webp", category: "Accessories" },
  { id: 19, name: "Round Logo Badge / Pin", price: "₹99", priceValue: 99, image: "/merchandise/m19.webp", category: "Accessories" },
  { id: 20, name: "Square Logo Sticker", price: "₹49", priceValue: 49, image: "/merchandise/m20.webp", category: "Accessories" },
];