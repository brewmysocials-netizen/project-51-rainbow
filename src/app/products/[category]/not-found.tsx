import type { Metadata } from "next";
import MessagePage from "@/app/components/errors/MessagePage";

export const metadata: Metadata = { title: "Category not found | 51 Rainbow Ice Cream" };

export default function CategoryNotFound() {
  return (
    <MessagePage
      is404
      title="That’s not on our menu"
      text="We don’t have a category with this name. Have a look at everything we do make."
      links={[
        { href: "/products", label: "See the menu" },
        { href: "/storelocator", label: "Find a parlour" },
      ]}
    />
  );
}
