/**
 * Original layered paper-cut green leaf illustration inspired by login UI.pdf (page 2).
 * Uses only brand palette tokens (#051F20, #0B2B26, #163832, #235347, #8EB69B, #DAF1DE).
 * Single subtle tonal green wash permitted by Hard Rule 4.3 #1.
 */
export function OrganicLeafVisual({ compact = false }) {
  return (
    <div
      aria-hidden="true"
      className={
        compact
          ? 'relative h-28 w-full overflow-hidden rounded-b-panel bg-gradient-to-br from-[#0B2B26] to-[#051F20]'
          : 'relative h-full min-h-[520px] w-full overflow-hidden rounded-r-panel bg-gradient-to-br from-[#163832] via-[#0B2B26] to-[#051F20]'
      }
    >
      <svg
        viewBox="0 0 600 760"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Layered paper-cut curved edge transitioning from white form panel */}
        <path
          d="M0 0 H150 C205 90 120 165 185 265 C250 365 130 445 190 555 C240 645 160 705 140 760 H0 Z"
          fill="#DAF1DE"
          opacity="0.18"
        />
        <path
          d="M0 0 H122 C175 95 92 175 155 275 C215 375 96 455 156 565 C208 655 128 708 112 760 H0 Z"
          fill="#8EB69B"
          opacity="0.32"
        />
        <path
          d="M0 0 H92 C144 100 66 182 126 280 C184 378 68 462 124 568 C174 658 98 710 82 760 H0 Z"
          fill="#FFFFFF"
        />

        {/* Deep organic botanical leaf fronds (original geometry) */}
        <g opacity="0.92">
          <path
            d="M420 -20 C360 110 340 240 390 365 C430 465 510 530 620 570 L620 -20 Z"
            fill="#163832"
          />
          <path
            d="M580 120 C450 150 340 250 285 385 C255 460 258 545 292 615 C365 505 460 400 590 330 Z"
            fill="#235347"
          />
          <path
            d="M565 145 C460 215 380 325 320 465 C300 510 288 558 292 615"
            stroke="#8EB69B"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
            opacity="0.55"
          />
        </g>

        {/* Secondary sage frond */}
        <g opacity="0.7">
          <path
            d="M610 410 C490 420 390 485 330 595 C305 642 292 700 296 765 C395 680 500 625 615 600 Z"
            fill="#8EB69B"
            opacity="0.4"
          />
          <path
            d="M275 80 C345 110 395 170 420 245 C360 220 300 175 268 115 Z"
            fill="#8EB69B"
            opacity="0.32"
          />
          <path
            d="M225 340 C285 352 338 388 370 438 C312 432 258 402 224 358 Z"
            fill="#DAF1DE"
            opacity="0.22"
          />
        </g>

        {/* Subtle geometric fern veins */}
        <g stroke="#DAF1DE" strokeOpacity="0.22" strokeWidth="1.6" strokeLinecap="round">
          <path d="M490 60 L545 35" />
          <path d="M472 110 L540 82" />
          <path d="M452 162 L526 135" />
          <path d="M432 218 L512 195" />
          <path d="M412 278 L494 258" />
          <path d="M394 340 L478 325" />
          <path d="M395 520 L495 492" />
          <path d="M368 585 L475 552" />
          <path d="M342 652 L456 616" />
        </g>
      </svg>

      {!compact && (
        <div className="absolute inset-x-10 bottom-10 max-w-sm rounded-card border border-mint/20 bg-[#051F20]/75 p-6 text-warm backdrop-blur-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-sage">
            Discover · Verify · Connect
          </p>
          <p className="mt-2 font-display text-xl font-semibold leading-snug text-white">
            Thoughtful care coordination built on verified trust.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-mint/80">
            Smart matching, administrator-reviewed documents, and protected role-based dashboards in one platform.
          </p>
        </div>
      )}
    </div>
  );
}
