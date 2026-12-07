/** Small stroke icons for the app shell (24px grid, currentColor). */
import type { SVGProps } from "react";

function Icon({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props}>
      {children}
    </svg>
  );
}

export const icons = {
  home: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20h5v-5h4v5h5V9.5" /></Icon>
  ),
  store: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><path d="M4 9h16l-1-4H5L4 9Z" /><path d="M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9" /><path d="M5 12v8h14v-8" /><path d="M10 20v-4h4v4" /></Icon>
  ),
  receipt: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" /><path d="M9 8h6M9 12h6M9 16h3" /></Icon>
  ),
  chef: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><path d="M7 14a4 4 0 1 1 1.3-7.8A4.5 4.5 0 0 1 16.7 6 4 4 0 1 1 17 14" /><path d="M7 14v6h10v-6" /><path d="M7 17h10" /></Icon>
  ),
  chart: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></Icon>
  ),
  logout: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 16l-4-4 4-4" /><path d="M6 12h10" /></Icon>
  ),
  login: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M11 8l4 4-4 4" /><path d="M15 12H4" /></Icon>
  ),
  menu: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><path d="M4 7h16M4 12h10M4 17h16" /></Icon>
  ),
  close: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><path d="M6 6l12 12M18 6 6 18" /></Icon>
  ),
  back: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><path d="M15 18l-6-6 6-6" /></Icon>
  ),
  collapse: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /><path d="M15 10l-2 2 2 2" /></Icon>
  ),
  sun: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></Icon>
  ),
  moon: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></Icon>
  ),
  monitor: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></Icon>
  ),
  user: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><circle cx="12" cy="8" r="4" /><path d="M4 20a8 8 0 0 1 16 0" /></Icon>
  ),
  pin: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><path d="M12 21s-6-5.7-6-10a6 6 0 1 1 12 0c0 4.3-6 10-6 10Z" /><circle cx="12" cy="11" r="2.5" /></Icon>
  ),
  gift: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M12 8v13" /><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" /><path d="M7.5 8a2.5 2.5 0 0 1 0-5C9 3 12 8 12 8s3-5 4.5-5a2.5 2.5 0 0 1 0 5" /></Icon>
  ),
  sparkles: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><path d="m12 3 1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7L12 3Z" /><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" /></Icon>
  ),
  help: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 0 1 4.9.7c0 1.6-2.4 2.1-2.4 3.5" /><circle cx="12" cy="17.2" r=".5" fill="currentColor" /></Icon>
  ),
  heart: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><path d="M12 20.4s-7-4.5-9.2-8.7A5.3 5.3 0 0 1 12 6.2a5.3 5.3 0 0 1 9.2 5.5C19 15.9 12 20.4 12 20.4Z" /></Icon>
  ),
  search: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Icon>
  ),
  users: (p: SVGProps<SVGSVGElement>) => (
    <Icon {...p}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M16 14.5a5 5 0 0 1 5.5 5.5" />
    </Icon>
  ),
};

export type IconName = keyof typeof icons;
