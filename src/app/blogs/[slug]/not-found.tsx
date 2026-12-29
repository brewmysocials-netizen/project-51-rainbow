import type { Metadata } from "next";
import MessagePage from "@/app/components/errors/MessagePage";

export const metadata: Metadata = { title: "Story not found | 51 Rainbow Ice Cream" };

export default function StoryNotFound() {
  return (
    <MessagePage
      is404
      title="We can’t find that story"
      text="It may have been taken down or moved. There are plenty more to read."
      links={[
        { href: "/blogs", label: "Read other stories" },
        { href: "/", label: "Go to the home page" },
      ]}
    />
  );
}
