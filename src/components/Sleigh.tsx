import { Gift } from "./Gift";

function Reindeer({ x, leader = false }: { x: number; leader?: boolean }) {
  return (
    <g transform={`translate(${x} 0)`}><g className="reindeer">
      <g fill="none" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 4L34 20L47 17M-22 6L-30 23L-46 25" stroke="#6b3f24" />
        <path d="M27 0L45 9L57 0M-28 2L-44 12L-58 7" stroke="#9a6238" />
      </g>
      <path d="M-34 -10L-47 -17L-39 2Z" fill="#f6ecd8" />
      <path d="M-37 0C-39 -18 -18 -22 4 -20C18 -19 24 -26 30 -40L47 -36C48 -16 39 5 20 9C0 13 -33 15 -37 0Z" fill="#9a6238" />
      <path d="M-35 4C-20 12 0 13 20 9C34 5 42 -6 45 -18C34 -4 16 0 -35 4Z" fill="#7b4a2a" />
      <path d="M38 -50C33 -62 37 -70 30 -80M35 -63L47 -75M35 -70L22 -73" fill="none" stroke="#e8c894" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M33 -47L20 -55L29 -40Z" fill="#7b4a2a" />
      <path d="M29 -38C28 -51 41 -55 50 -51L66 -43C71 -40 69 -33 62 -33L46 -32C38 -31 30 -31 29 -38Z" fill="#9a6238" />
      <circle cx="49" cy="-44" r="2.4" fill="#2b1a20" />
      {leader && <circle cx="67" cy="-39" r="13" fill="#ff6b62" opacity="0.4" />}
      <circle cx="67" cy="-39" r={leader ? 6.5 : 4} fill={leader ? "#ef3b40" : "#2b1a20"} />
      <path d="M21 -27Q31 -17 44 -19" fill="none" stroke="#cf2734" strokeWidth="7" /><circle cx="34" cy="-15" r="4.5" fill="#ffd45e" />
    </g></g>
  );
}

/** Santa is busy with the loto: an elf drives. It flies to the right. */
export function Sleigh() {
  return (
    <svg viewBox="-100 -125 600 175" aria-hidden="true">
      <path d="M44 -22Q100 -2 152 -16T272 -16T392 -16" fill="none" stroke="#4a2414" strokeWidth="3" />
      {/* Sack and presents */}
      <path d="M-66 -24C-84 -70 -60 -92 -36 -92C-10 -92 2 -60 -6 -22Z" fill="#14613a" /><path d="M-66 -24C-80 -62 -62 -86 -44 -88C-54 -62 -50 -40 -44 -24Z" fill="#1f8250" />
      <Gift x={-44} y={-74} w={34} h={30} paper="cream" /><Gift x={-14} y={-60} w={28} h={26} paper="red" />
      {/* Elf */}
      <g className="elf">
        <path d="M6 -16C2 -44 10 -56 22 -56C36 -56 42 -42 38 -16Z" fill="#2b9b62" /><path d="M8 -32H39" stroke="#ffd45e" strokeWidth="5" />
        <path d="M30 -46L48 -30" stroke="#1f8250" strokeWidth="10" strokeLinecap="round" /><circle cx="50" cy="-28" r="6" fill="#fffaf0" />
        <path d="M8 -70L-7 -78L10 -62Z" fill="#eeb892" /><circle cx="22" cy="-68" r="15" fill="#f8cfae" />
        <circle cx="28" cy="-70" r="2.2" fill="#2b1a20" /><circle cx="36" cy="-66" r="3.5" fill="#ee8d7c" />
        <path d="M22 -60Q28 -55 33 -60" fill="none" stroke="#8a1522" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M6 -74C8 -96 -4 -104 -18 -100C0 -118 36 -108 39 -76Z" fill="#cf2734" /><circle cx="-19" cy="-99" r="6.5" fill="#fffaf0" />
        <path d="M6 -75Q22 -84 39 -76" fill="none" stroke="#fffaf0" strokeWidth="8" strokeLinecap="round" />
      </g>
      {/* Sleigh */}
      <path d="M-44 12V32M18 12V32" stroke="#cf8a14" strokeWidth="5" /><path d="M-72 33H44C62 33 70 18 60 6" fill="none" stroke="#ffd45e" strokeWidth="6" strokeLinecap="round" />
      <path d="M-84 -46C-66 -48 -62 -24 -44 -22H16C32 -22 38 -34 40 -46H56C60 -10 44 15 16 15H-40C-70 15 -86 -12 -84 -46Z" fill="#cf2734" />
      <path d="M-76 -14C-70 4 -56 15 -40 15H16C40 15 54 -2 56 -26C44 -4 30 2 8 2H-40C-56 2 -68 -4 -76 -14Z" fill="#a51a28" />
      <path d="M-84 -46C-66 -48 -62 -24 -44 -22H16C32 -22 38 -34 40 -46H56" fill="none" stroke="#ffd45e" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <Reindeer x={172} /><Reindeer x={292} /><Reindeer x={412} leader />
    </svg>
  );
}
