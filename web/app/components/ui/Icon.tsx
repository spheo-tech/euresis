import type { SVGProps } from "react";

export type IconName =
  | "search"
  | "clipboard"
  | "user"
  | "upload"
  | "check"
  | "chevronLeft"
  | "chevronRight"
  | "sparkle"
  | "logout"
  | "file"
  | "location"
  | "wallet"
  | "building"
  | "bell";

const PATHS: Record<IconName, string> = {
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-4.2-4.2",
  clipboard: "M9 4h6v3H9zM7 5H5v15h14V5h-2M9 11h6M9 15h4",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20a7 7 0 0 1 14 0",
  upload: "M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2",
  check: "m5 12.5 4.5 4.5L19 7.5",
  chevronLeft: "m14.5 5-6 7 6 7",
  chevronRight: "m9.5 5 6 7-6 7",
  sparkle: "M12 3.5 13.8 9l5.7 1.8-5.7 1.9L12 18.5l-1.8-5.8L4.5 10.8 10.2 9 12 3.5Z",
  logout: "M14 7V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-2M10 12h10m0 0-3.5-3.5M20 12l-3.5 3.5",
  file: "M13 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V8m-5-5 5 5m-5-5v5h5",
  location: "M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  wallet: "M3 8a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2M3 8v9a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-3M3 8h16m2 3h-4a2 2 0 1 0 0 4h4v-4Z",
  bell: "M18 9a6 6 0 1 0-12 0c0 4.5-1.5 5.5-1.5 6.5h15C19.5 14.5 18 13.5 18 9ZM10 19a2 2 0 0 0 4 0",
  building: "M4 21V6a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v15M14 10h5a1 1 0 0 1 1 1v10M4 21h17M8 9h2M8 13h2M8 17h2",
};

interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 20, ...props }: IconProps) {
  return (
    <svg
      {...props}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
