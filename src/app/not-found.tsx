import type { Metadata } from "next";
import MessagePage from "./components/errors/MessagePage";

export const metadata: Metadata = { title: "Page not found | 51 Rainbow Ice Cream" };

export default function NotFound() {
  return (
    <MessagePage
      is404
      title="This page has melted away"
      text="The link may be old, or the address may have a typo. The ice cream is still here, though."
      links={[
        { href: "/products", label: "See the menu" },
        { href: "/storelocator", label: "Find a parlour" },
        { href: "/", label: "Go to the home page" },
      ]}
    />
  );
}
