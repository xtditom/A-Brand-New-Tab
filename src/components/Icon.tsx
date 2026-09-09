const paths: Record<string, string> = {
  search: 'm21 21-4.5-4.5 M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0',
  plus: 'M12 5v14M5 12h14',
  close: 'm6 6 12 12M6 18 18 6',
  settings: 'M4 7h16M4 17h16M8 4v6M16 14v6',
  arrow: 'M5 12h14m-5-5 5 5-5 5',
  chevron: 'm8 4 8 8-8 8',
  down: 'm6 9 6 6 6-6',
  up: 'm6 15 6-6 6 6',
  shield: 'M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6l-8-3Zm-4 9 3 3 5-6',
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  moon: 'M20 15.5A9 9 0 0 1 8.5 4 9 9 0 1 0 20 15.5Z',
  grid: 'M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
  link: 'm10 13 4-4m-5-2 2-2a5 5 0 0 1 7 7l-2 2m-7-4-2 2a5 5 0 0 0 7 7l2-2',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a8 8 0 0 1 16 0v2',
  database:
    'M20 5c0 2-4 3-8 3S4 7 4 5s4-3 8-3 8 1 8 3Zm0 0v14c0 2-4 3-8 3s-8-1-8-3V5m0 7c0 2 4 3 8 3s8-1 8-3',
  check: 'm5 12 4 4L19 6',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  edit: 'm15 4 5 5M4 20l5-1L21 7l-5-5L4 14v6Z',
  clock: 'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  tasks: 'm3 6 2 2 3-4m-5 9 2 2 3-4M11 6h10M11 13h10M11 20h10',
  notes: 'M5 3h14v14l-4 4H5V3Zm10 18v-6h4M8 7h8M8 11h8',
  focus: 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  play: 'm8 4 12 8-12 8V4Z',
  pause: 'M8 4v16M16 4v16',
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  calculator: 'M5 2h14v20H5V2Zm3 4h8v4H8Zm0 8h1m6 0h1m-8 4h1m6 0h1',
  calendar: 'M3 5h18v16H3V5Zm4-3v6m10-6v6M3 11h18m-14 4h2m4 0h2m-8 3h2',
  world: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2c6 6 6 14 0 20-6-6-6-14 0-20Z',
  quote: 'M4 6h6v7H5c0 3 2 4 4 5M14 6h6v7h-5c0 3 2 4 4 5',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5',
  image: 'M3 3h18v18H3V3Zm0 14 6-6 4 4 3-3 5 5M8 7h.01',
  mail: 'M3 5h18v14H3V5Zm0 0 9 8 9-8',
  github:
    'M9 19c-4 1-4-2-6-2m12 5v-4c0-1 0-2-1-2 4 0 6-2 6-6 0-2-1-3-2-4 0-1 0-3-1-3l-4 2h-2L7 3C6 3 6 5 6 6c-1 1-2 2-2 4 0 4 2 6 6 6-1 0-1 1-1 2v4',
  figma:
    'M12 3H8a4 4 0 0 0 0 8h4V3Zm0 0h4a4 4 0 0 1 0 8h-4M12 11H8a4 4 0 0 0 0 8h4V11Zm0 0h4a4 4 0 1 1-4 4M12 19v1a4 4 0 1 1-4-4',
  keyboard:
    'M2 5h20v14H2V5Zm4 4h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M10 13h.01M14 13h.01M18 13h.01M8 16h8',
  expand: 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
};
export function Icon({
  name,
  size = 20,
  className = '',
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      class={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name] ?? paths.link} />
    </svg>
  );
}
