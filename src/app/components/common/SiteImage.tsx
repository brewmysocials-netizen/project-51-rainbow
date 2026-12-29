import type { ComponentProps } from "react";
import Image from "next/image";

/**
 * next/image for content that can be edited in /admin. Uploaded files live in R2
 * and are served from /media/, which the image optimizer cannot read (it only sees
 * bundled assets). They are already resized to WebP in the browser before upload.
 */
export default function SiteImage(props: ComponentProps<typeof Image>) {
  const isUpload =
    typeof props.src === "string" && props.src.startsWith("/media/");
  // alt is required by the props type, so callers always provide it.
  // eslint-disable-next-line jsx-a11y/alt-text
  return <Image {...props} unoptimized={isUpload || props.unoptimized} />;
}
