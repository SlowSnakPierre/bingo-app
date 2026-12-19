const CHIMNEYS = [[815, 620], [987, 610], [1279, 610], [1637, 616]] as const;
const TWINKLES = [[-22, -100], [12, -113], [26, -80], [-6, -64], [38, -44], [-42, -36], [6, -28]] as const;

/** What moves in the village. Apart from the landscape, which is thus never repainted. */
export function VillageLife({ treeLit }: { treeLit: boolean }) {
  return (
    <svg className="landscape" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMax slice">
      {CHIMNEYS.map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`} fill="#e6edf9">
          {[0, 1, 2].map((puff) => <circle key={puff} className="smoke" r="7" style={{ animationDelay: `${-puff * 2 - i * 0.7}s` }} />)}
        </g>
      ))}
      {treeLit && (
        <g transform="translate(1096 752)">
          <g className="tree-star" fill="#ffe08a">
            <path d="M0 -44Q3 -4 44 0Q3 4 0 44Q-3 4 -44 0Q-3 -4 0 -44Z" transform="translate(0 -160)" opacity="0.8" />
          </g>
          {TWINKLES.map(([x, y], i) => (
            <path key={i} className="tree-light" style={{ animationDelay: `${-i * 0.37}s` }} fill="#fff3c4"
              d={`M${x} ${y - 13}q1.5 11.5 13 13q-11.5 1.5 -13 13q-1.5 -11.5 -13 -13q11.5 -1.5 13 -13Z`} />
          ))}
        </g>
      )}
    </svg>
  );
}
