export function Knight() {
  return (
    <svg className="art" viewBox="0 0 500 360" aria-hidden="true">
      <defs>
        <linearGradient id="jade" x1="0" x2=".86" y2=".8">
          <stop stopColor="#e1ffdc" />
          <stop offset=".36" stopColor="#89e7ba" />
          <stop offset=".72" stopColor="#34a889" />
          <stop offset="1" stopColor="#12534b" />
        </linearGradient>
        <linearGradient id="shade">
          <stop stopColor="#10342f" />
          <stop offset=".58" stopColor="#1a6658" />
          <stop offset="1" stopColor="#82d2ab" />
        </linearGradient>
        <linearGradient id="rim">
          <stop stopColor="#6fb495" />
          <stop offset=".25" stopColor="#daffda" />
          <stop offset=".52" stopColor="#70d1a9" />
          <stop offset=".8" stopColor="#267660" />
          <stop offset="1" stopColor="#103d38" />
        </linearGradient>
        <radialGradient id="fade">
          <stop offset=".19" stopColor="white" />
          <stop offset="1" />
        </radialGradient>
        <mask id="board">
          <ellipse cx="251" cy="262" rx="270" ry="109" fill="url(#fade)" />
        </mask>
        <pattern
          id="checks"
          width="120"
          height="120"
          patternUnits="userSpaceOnUse"
        >
          <path fill="#519980" d="M0 0H60V60H0ZM60 60H120V120H60Z" />
          <path
            fill="none"
            stroke="#81bf9f"
            strokeWidth="1"
            d="M0 0H120V120H0ZM60 0V120M0 60H120"
          />
        </pattern>
        <path
          id="star"
          d="M0 -12 Q1 -1 10 0 Q1 1 0 12 Q-1 1 -10 0 Q-1 -1 0 -12"
        />
      </defs>
      <g mask="url(#board)">
        <g transform="matrix(.97 .43 -1 .44 246 262)">
          <rect
            x="-400"
            y="-400"
            width="800"
            height="800"
            opacity=".65"
            fill="url(#checks)"
          />
        </g>
      </g>
      <g fill="none" stroke="currentColor" opacity=".24">
        <circle cx="255" cy="168" r="140" strokeDasharray="2 5" />
        <path d="M130 250A143 143 0 0 1 253 25M315 45A142 142 0 0 1 390 185" />
        <ellipse
          cx="250"
          cy="172"
          rx="208"
          ry="63"
          transform="rotate(-26 250 172)"
        />
      </g>
      <g fill="currentColor">
        <use href="#star" transform="translate(381 95) scale(1.36)" />
        <use href="#star" transform="translate(100 181)" />
        <use href="#star" transform="translate(167 55) scale(.6)" />
        <circle cx="120" cy="119" r="3" />
        <circle cx="407" cy="187" r="2" />
        <circle cx="314" cy="40" r="2" />
      </g>
      <ellipse
        cx="269"
        cy="269"
        rx="106"
        ry="24"
        fill="#071d19"
        opacity=".65"
      />
      <g strokeLinejoin="round" stroke="#103d35" strokeWidth="1.3">
        <path
          fill="url(#rim)"
          d="M167 246Q156 251 156 266C158 296 340 296 343 266Q343 252 332 246Z"
        />
        <ellipse fill="url(#jade)" cx="249" cy="246" rx="83" ry="20" />
        <path
          fill="url(#shade)"
          d="M180 222L170 244C173 265 324 266 329 244L318 221Z"
        />
        <ellipse cx="249" cy="222" rx="72" ry="17" fill="url(#rim)" />
        <path
          fill="url(#shade)"
          d="M209 89L226 51L242 73C313 63 362 136 325 225Q298 241 262 229L251 122Z"
        />
        <path fill="#103f38" d="M235 83C294 58 353 137 306 226L286 229Z" />
        <path
          fill="url(#jade)"
          stroke="#a9f6cc"
          d="M208 89L201 51Q222 57 234 80C295 84 330 157 291 226Q236 242 184 221Q180 198 207 173Q236 149 232 129L208 144L188 148L161 171L138 161L130 141L181 94Q190 86 208 89Z"
        />
        <path
          fill="#298774"
          stroke="none"
          d="M201 51L217 90L208 89Z M130 141L152 147L161 171L138 161Z"
        />
        <path
          fill="#175e54"
          d="M152 147L178 136L214 113L200 137L179 143L161 171Z"
        />
        <path
          fill="url(#shade)"
          d="M182 223Q190 199 223 178Q258 155 248 115Q291 176 228 206L212 232Z"
        />
        <path
          fill="#9cedbf"
          stroke="none"
          d="M187 220Q184 205 219 171Q240 148 232 129Q248 151 219 183Z"
        />
        <path
          fill="#12483f"
          d="M181 111L205 100L197 111Z M143 139L153 130L151 139Z"
        />
        <path
          d="M239 83Q320 113 277 228M173 249Q225 275 327 249M160 262Q211 289 337 264"
          fill="none"
          stroke="#c8ffdc"
          opacity=".62"
        />
        {Array.from({ length: 13 }, (_, i) => (
          <path
            key={i}
            d="M0 -78L5 -88"
            transform={'translate(248 159) rotate(' + (i * 10 + 4) + ')'}
            stroke="#a6eac4"
            opacity=".56"
          />
        ))}
      </g>
      <use
        href="#star"
        fill="#fffbe0"
        transform="translate(222 81) scale(.75)"
      />
    </svg>
  )
}
