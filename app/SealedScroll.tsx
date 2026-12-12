import { useId } from 'react';
import './sealed-scroll.css';

// Silk in shadow, midtone and light. The inked borders pick up the darker thread.
const silk = [
  ['#24514a', '#78ae98', '#d9ebcc'],
  ['#78512e', '#d09b51', '#ffe2a4'],
  ['#244765', '#6496ae', '#cce3df'],
  ['#583e58', '#9d7c92', '#ead0c8'],
  ['#763527', '#c16a46', '#ffc795'],
  ['#374925', '#8a9a58', '#ece7b2'],
];

export function SealedScroll({ variant = 0, ready = false }: { variant?: number; ready?: boolean }) {
  const prefix = 'roll' + useId().replace(/[^A-Za-z0-9]/g, '');
  const ref = (part: string) => 'url(#' + prefix + part + ')';
  const [shade, thread, light] = silk[Math.abs(Math.floor(variant)) % silk.length];

  return (
    <svg
      className="sealed-scroll"
      data-ready={ready}
      viewBox="0 0 600 300"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={prefix + 'silk'} x2="0" y2="1">
          <stop stopColor={thread} />
          <stop offset=".06" stopColor={light} />
          <stop offset=".27" stopColor={thread} />
          <stop offset=".47" stopColor={light} />
          <stop offset=".7" stopColor={thread} />
          <stop offset="1" stopColor={shade} />
        </linearGradient>
        <linearGradient id={prefix + 'metal'} x2="0" y2="1">
          <stop stopColor="#f3cd82" />
          <stop offset=".08" stopColor="#89552a" />
          <stop offset=".23" stopColor="#e0a757" />
          <stop offset=".44" stopColor="#fff4ba" />
          <stop offset=".67" stopColor="#c28c4a" />
          <stop offset=".93" stopColor="#764126" />
          <stop offset="1" stopColor="#d19f51" />
        </linearGradient>
        <linearGradient id={prefix + 'wood'} x2="0" y2="1">
          <stop stopColor="#261112" />
          <stop offset=".35" stopColor="#754334" />
          <stop offset=".42" stopColor="#a56747" />
          <stop offset=".53" stopColor="#4b2720" />
          <stop offset="1" stopColor="#130c0e" />
        </linearGradient>
        <linearGradient id={prefix + 'red'} x1=".09" y1="0" x2=".91" y2="1">
          <stop stopColor="#f67742" />
          <stop offset=".39" stopColor="#be3221" />
          <stop offset="1" stopColor="#781615" />
        </linearGradient>
        <radialGradient id={prefix + 'shadow'}>
          <stop stopColor="#080e10" stopOpacity=".83" />
          <stop offset="1" stopColor="#080e10" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={prefix + 'glow'}>
          <stop stopColor="#ffdda1" />
          <stop offset="1" stopColor="#ffe286" stopOpacity="0" />
        </radialGradient>
        <pattern id={prefix + 'brocade'} width="44" height="24" patternUnits="userSpaceOnUse">
          <path
            d="M-22 12Q0-12 22 12T66 12 M-22 9Q0-15 22 9T66 9 M-22 15Q0-9 22 15T66 15 M0 6V16M22 9V18"
            fill="none"
            stroke="#ffefb6"
            strokeWidth="1.3"
          />
          <path d="M0 2L4 7 0 12 -4 7ZM44 2L48 7 44 12 40 7ZM22 12L26 17 22 22 18 17Z" fill="#fff4c7" />
        </pattern>
        <g id={prefix + 'knob'}>
          <path d="M0-17H34L54-10V10L34 17H0Z" fill={ref('wood')} />
          <path d="M3-17V17M10-17V17M31-17V17" stroke={ref('metal')} strokeWidth="4" />
          <ellipse rx="6" ry="18" fill={ref('metal')} />
          <ellipse rx="3.6" ry="14" fill="#49271e" />
        </g>
        <clipPath id={prefix + 'edge'}>
          <rect width="530" height="84" />
        </clipPath>
        <g id={prefix + 'hem'}>
          <path d="M0 0Q17 42 0 84" stroke={shade} strokeWidth="29" />
          <path d="M0 0Q17 42 0 84" stroke={ref('metal')} strokeWidth="19" />
          <path d="M0 0Q17 42 0 84" stroke={shade} strokeWidth="11" />
          <path d="M0 0Q17 42 0 84" stroke="#ffde88" strokeWidth="6" strokeDasharray="2 4" />
        </g>
        <g id={prefix + 'bolt'}>
          <use href={'#' + prefix + 'knob'} transform="translate(561 42) scale(-1 1)" />
          <path d="M86 0H512C538 0 538 84 512 84H86Z" fill={ref('silk')} />
          <path d="M86 0H512C538 0 538 84 512 84H86Z" fill={ref('brocade')} opacity=".64" />
          <g fill="none" clipPath={ref('edge')}>
            <use href={'#' + prefix + 'hem'} x="124" />
            <use href={'#' + prefix + 'hem'} x="470" />
          </g>
          <ellipse cx="86" cy="42" rx="22" ry="42" fill="#f5d293" stroke="#8e5a32" strokeWidth="2" />
          {[0, 1, 2, 3].map((i) => (
            <ellipse
              key={i}
              cx="86"
              cy="42"
              rx={19 - 3 * i}
              ry={38 - 5 * i}
              fill="#fce8bf"
              stroke="#ac8456"
              strokeWidth="1.4"
            />
          ))}
          <use href={'#' + prefix + 'knob'} x="35" y="42" />
          <path d="M85 1H514" stroke="#fff1bc" strokeWidth="2" opacity=".9" />
        </g>
        <path id={prefix + 'petal'} d="M0-7 C-15-14-13-29 0-26 C13-29 15-14 0-7Z M0-12V-21" />
        <path id={prefix + 'tail'} d="M0 0 C40 18 53 75 88 80 S155 45 186 62" />
        <path id={prefix + 'spark'} d="M0-12Q1-1 9 0Q1 1 0 12Q-1 1-9 0Q-1-1 0-12" fill="#ffedb8" />
      </defs>
      {ready && <ellipse className="sealed-halo" cx="304" cy="141" rx="294" ry="140" fill={ref('glow')} />}
      <g transform="rotate(-10 300 142)">
        <ellipse cx="302" cy="219" rx="275" ry="39" fill={ref('shadow')} />
        <use href={'#' + prefix + 'bolt'} y="54" />
        <use href={'#' + prefix + 'bolt'} x="10" y="136" />
        <path
          d="M240 52H363Q378 91 362 136Q378 178 363 224H240Q250 178 237 136Q249 91 240 52"
          fill="#191512"
          opacity=".26"
        />
        <path
          d="M252 52H349Q366 94 350 136Q366 181 350 222H253Q265 181 251 136Q264 94 252 52"
          fill={ref('metal')}
          stroke="#8d502b"
          strokeWidth="2"
        />
        <path
          d="M262 52H339Q356 94 340 136Q356 181 340 222H263Q275 181 261 136Q274 94 262 52"
          fill="#22392c"
          fillOpacity=".86"
          stroke="#fada98"
          strokeWidth="2"
        />
        <path
          d="M262 52H339Q356 94 340 136Q356 181 340 222H263Q275 181 261 136Q274 94 262 52"
          fill={ref('brocade')}
          opacity=".51"
        />
        <path d="M297 52Q311 94 297 136Q315 181 297 222" fill="none" stroke="#812417" strokeWidth="26" />
        <path d="M297 52Q311 94 297 136Q315 181 297 222" fill="none" stroke="#db4e2e" strokeWidth="17" />
        <path d="M298 52Q312 94 298 136Q316 181 298 222" fill="none" stroke="#ffb460" strokeWidth="3" />
        <g transform="translate(304 139)">
          <g fill="none" strokeLinecap="round">
            <use href={'#' + prefix + 'tail'} y="3" stroke="#4d1f13" strokeWidth="15" opacity=".33" />
            <use href={'#' + prefix + 'tail'} stroke="#9b2417" strokeWidth="12" />
            <use href={'#' + prefix + 'tail'} stroke="#ef6741" strokeWidth="6" />
            <use href={'#' + prefix + 'tail'} stroke="#ffd280" strokeWidth="2" />
          </g>
          <g transform="translate(184 60) rotate(18)">
            <path d="M0 0C37-8 32 22 74 10L67 42C34 45 35 12 0 13Z" fill={ref('red')} />
            <path
              d="M0 3Q22 0 36 11T73 16 M0 9Q22 7 36 22T68 36"
              stroke="#f89458"
              strokeWidth="2.6"
              fill="none"
            />
            <g fill="none" strokeLinecap="round" strokeWidth="2.4">
              <path
                stroke="#d84c2c"
                d="M13 1Q24-4 39 5T83 7M18 2Q31 1 45 10T79 13 M29 13Q49 30 78 21 M17 10C40 21 42 40 77 35 M16 13C42 18 38 50 72 43"
              />
              <path stroke="#ffa160" d="M19 6Q27 4 42 16T84 18 M23 10C47 29 54 33 79 28 M27 18Q49 42 73 39" />
            </g>
            <rect x="4" y="-4" width="16" height="21" rx="4" fill={ref('metal')} />
            <circle r="8" cy="6" fill="#e8b561" stroke="#782f1a" strokeWidth="3" />
          </g>
          <ellipse rx="52" ry="50" cy="6" fill={ref('shadow')} />
          <circle r="42" cy="3" fill="#73231a" />
          <circle r="41" fill={ref('red')} stroke="#ffdc93" strokeWidth="3.4" />
          <circle r="34" fill="none" stroke="#ffdf94" strokeWidth="1.8" />
          <g stroke="#ffe5a7" fill="none" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
            {[0, 72, 144, 216, 288].map((d) => (
              <use key={d} href={'#' + prefix + 'petal'} transform={'rotate(' + d + ')'} />
            ))}
          </g>
          <circle r="4" fill="#ffe5a7" />
        </g>
      </g>
      {ready && (
        <g className="sealed-glints">
          <use href={'#' + prefix + 'spark'} x="139" y="55" />
          <use href={'#' + prefix + 'spark'} x="469" y="238" />
          <use href={'#' + prefix + 'spark'} x="351" y="33" />
        </g>
      )}
    </svg>
  );
}
