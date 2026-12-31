const PATHS = {
  home: "M3 11 12 4l9 7M5.5 9.5V20h13V9.5M10 20v-5.5h4V20",
  blogs: "M5 4h11l3 3v13H5zM9 10h6M9 13.5h6M9 17h3.5",
  events: "M4 6h16v14H4zM4 10.5h16M8.5 3.5V8M15.5 3.5V8",
  products: "M7.2 10a4.8 4.8 0 1 1 9.6 0M5.5 10h13L12 21.5zM9.2 16.4l5-6.4",
  "product-categories": "M3.5 4.500h8l9 9-7 7-10-10zM8 9h.01",
  "blog-categories": "M3.5 4.500h8l9 9-7 7-10-10zM8 9h.01",
  club: "m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z",
  gallery: "M4 5h16v14H4zM4 16l4.5-4.5 4 4L15 13l5 4.5M15.5 9.2h.01",
  media: "M3.5 7V5h6l2 2.5h9V19h-17zM12 16.5v-5.5M9.5 13l2.5-2.5 2.5 2.5",
  account: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4.5 20.5c.6-3.7 3.6-5.5 7.5-5.500s6.9 1.8 7.5 5.5",
  team: "M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M2.5 19.500c.5-3.200 3-4.800 6.500-4.800s6 1.600 6.500 4.800M16 5a3.300 3.300 0 0 1 0 6.300M18 15.200c2 .700 3.200 2.100 3.500 4.300",
  computer: "M4 5h16v11H4zM2.5 19.500h19",
  phone: "M7.5 3h9v18h-9zM11 18h2",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13M15.5 15.5 20.5 20.5",
  plus: "M12 5v14M5 12h14",
  external: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  more: "M5.5 12h.01M12 12h.01M18.5 12h.01",
  close: "M6 6l12 12M18 6 6 18",
  back: "M11 5l-7 7 7 7M4 12h16",
  menu: "M4 7h16M4 12h16M4 17h16",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 2.500v2M12 19.500v2M2.5 12h2M19.5 12h2M5.3 5.300l1.4 1.400M17.3 17.300l1.4 1.400M18.7 5.300l-1.4 1.400M6.7 17.300l-1.4 1.4",
  moon: "M20 14.500A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5",
  logout: "M14 4H5v16h9M10 12h11M17.5 8.5 21 12l-3.5 3.5",
  list: "M4 6.500h16M4 12h16M4 17.500h16",
  grid: "M4 4h6.500v6.500H4zM13.5 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.5 13.500H20V20h-6.500z",
  drag: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01",
  check: "m5 12.5 4.5 4.500L19 7.5",
  alert: "M12 4 2.5 20h19zM12 10v4.500M12 17.300h.01",
  copy: "M8.5 8.500H20V20H8.500zM15.5 8.500V4H4v11.500h4.5",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  file: "M6 3.500h8l4 4v13H6zM14 3.500v4h4",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const heavy = name === "more" || name === "drag";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={heavy ? 2.6 : 1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
