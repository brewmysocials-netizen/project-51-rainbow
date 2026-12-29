"use client";

import { useEffect } from "react";
import MessagePage from "./components/errors/MessagePage";

export default function SiteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <MessagePage
      title="Something went wrong"
      text="This page did not load properly. Trying again usually fixes it."
      action={
        <button type="button" onClick={() => retry()}>
          Try again
        </button>
      }
      links={[{ href: "/", label: "Go to the home page" }]}
    />
  );
}
