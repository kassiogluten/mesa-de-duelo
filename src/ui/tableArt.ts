// Ilustração do "Monte sua mesa" da tela inicial (item 158): a mesa de taverna sob o lampião, com os quatro lugares e os símbolos de mana.

/** Desenhada à mão (não é arte de carta): o seu lugar em dourado, um bot em azul, uma pessoa, um lugar vago, e o lado do texto mais escuro. */
export const TABLE_ART = `<svg class="table-art" viewBox="0 0 760 330" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
  <defs>
  <radialGradient id="ta-lamp" cx="50%" cy="8%" r="75%"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".45"/><stop offset=".35" stop-color="#c8742a" stop-opacity=".18"/><stop offset="1" stop-color="#0b0a12" stop-opacity="0"/></radialGradient>
  <linearGradient id="ta-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1420"/><stop offset="1" stop-color="#0b0a12"/></linearGradient>
  <radialGradient id="ta-felt" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#2f6a49"/><stop offset=".7" stop-color="#1b3f2c"/><stop offset="1" stop-color="#112a1d"/></radialGradient>
  <linearGradient id="ta-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4b25"/><stop offset="1" stop-color="#3a2210"/></linearGradient>
  <linearGradient id="ta-back" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b2a5a"/><stop offset="1" stop-color="#1c1430"/></linearGradient>
  <radialGradient id="ta-me" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#f2b54c" stop-opacity=".55"/><stop offset="1" stop-color="#f2b54c" stop-opacity="0"/></radialGradient>
  <radialGradient id="ta-bot" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#59b5ff" stop-opacity=".45"/><stop offset="1" stop-color="#59b5ff" stop-opacity="0"/></radialGradient>
  <filter id="ta-soft"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <rect width="760" height="330" fill="url(#ta-wall)"/>
  <g stroke="#ffffff08" stroke-width="2">
  <line x1="0" y1="40" x2="760" y2="40"/><line x1="0" y1="80" x2="760" y2="80"/><line x1="0" y1="120" x2="760" y2="120"/>
  </g>
  <rect width="760" height="330" fill="url(#ta-lamp)" transform="translate(190 0)"/>
  <g transform="translate(280 34) scale(.7)">
  <line x1="380" y1="-60" x2="380" y2="26" stroke="#5a3b22" stroke-width="3"/>
  <circle cx="380" cy="34" r="22" fill="#ffcf7a" opacity=".25" filter="url(#ta-soft)"/>
  <path d="M368 26h24l-4 18h-16z" fill="#3a2210"/><rect x="372" y="30" width="16" height="12" rx="2" fill="#ffd98f"/>
  <ellipse cx="380" cy="232" rx="300" ry="92" fill="#000" opacity=".5" filter="url(#ta-soft)"/>
  <ellipse cx="380" cy="214" rx="292" ry="88" fill="url(#ta-wood)"/>
  <ellipse cx="380" cy="208" rx="270" ry="76" fill="url(#ta-felt)"/>
  <ellipse cx="380" cy="208" rx="270" ry="76" fill="none" stroke="#d9a441" stroke-opacity=".35" stroke-width="1.5"/>
  <ellipse cx="380" cy="190" rx="170" ry="40" fill="#ffcf7a" opacity=".10" filter="url(#ta-soft)"/>
  <g transform="translate(372 182) rotate(-4)"><rect x="-13" y="-18" width="26" height="36" rx="3" fill="url(#ta-back)" stroke="#d9a441" stroke-opacity=".7"/><rect x="-10" y="-21" width="26" height="36" rx="3" fill="url(#ta-back)" stroke="#d9a441" stroke-opacity=".7"/><circle cx="3" cy="-3" r="6" fill="none" stroke="#d9a441" stroke-opacity=".6"/></g>
  <g transform="translate(250 220) rotate(-14)"><rect x="-14" y="-19" width="28" height="38" rx="3" fill="#e9e2cc"/><rect x="-11" y="-16" width="22" height="15" fill="#8b5a3c"/><rect x="-11" y="2" width="22" height="2" fill="#0003"/><rect x="-11" y="7" width="16" height="2" fill="#0003"/></g>
  <g transform="translate(284 232) rotate(6)"><rect x="-14" y="-19" width="28" height="38" rx="3" fill="#e9e2cc"/><rect x="-11" y="-16" width="22" height="15" fill="#3d6f9a"/><rect x="-11" y="2" width="22" height="2" fill="#0003"/></g>
  <g transform="translate(500 214) rotate(12)"><rect x="-14" y="-19" width="28" height="38" rx="3" fill="#e9e2cc"/><rect x="-11" y="-16" width="22" height="15" fill="#6b3d74"/><rect x="-11" y="2" width="22" height="2" fill="#0003"/></g>
  <g transform="translate(458 168) rotate(80)"><rect x="-14" y="-19" width="28" height="38" rx="3" fill="url(#ta-back)" stroke="#d9a441" stroke-opacity=".6"/></g>
  <g transform="translate(305 166) rotate(-70)"><rect x="-14" y="-19" width="28" height="38" rx="3" fill="url(#ta-back)" stroke="#d9a441" stroke-opacity=".6"/></g>
  <g transform="translate(228 104)"><circle r="26" fill="#f7f0d2" opacity=".28" filter="url(#ta-soft)"/><circle r="15" fill="#f7f0d2" stroke="#00000066" stroke-width="1.5"/><g transform="translate(-9 -9) scale(.75)" fill="#1b1720"><circle cx="12" cy="12" r="4"/><path d="M11 0h2v5h-2zm0 19h2v5h-2zM0 11h5v2H0zm19 0h5v2h-5zM3 2l4 4-1 2-4-4zm14 15 5 4-2 2-4-5zM2 20l4-4 2 1-4 5zM17 7l-1-1 4-4 2 2z"/></g></g>
  <g transform="translate(302 76)"><circle r="26" fill="#67a5d7" opacity=".28" filter="url(#ta-soft)"/><circle r="15" fill="#67a5d7" stroke="#00000066" stroke-width="1.5"/><g transform="translate(-9 -9) scale(.75)" fill="#1b1720"><path d="M12 1C9 7 4 11 4 16a8 8 0 0 0 16 0c0-5-5-9-8-15zm4 17c-2 3-5 2-5 2 5-2 4-6 5-6 1 0 1 2 0 4z"/></g></g>
  <g transform="translate(380 66)"><circle r="26" fill="#a493a6" opacity=".28" filter="url(#ta-soft)"/><circle r="15" fill="#a493a6" stroke="#00000066" stroke-width="1.5"/><g transform="translate(-9 -9) scale(.75)" fill="#1b1720"><path d="M12 2a9 9 0 0 0-9 9c0 4 2 6 5 7v4h8v-4c3-1 5-3 5-7a9 9 0 0 0-9-9zM6 10h4v4H6zm8 0h4v4h-4zm-4 6 2-3 2 3z"/></g></g>
  <g transform="translate(458 76)"><circle r="26" fill="#e87c61" opacity=".28" filter="url(#ta-soft)"/><circle r="15" fill="#e87c61" stroke="#00000066" stroke-width="1.5"/><g transform="translate(-9 -9) scale(.75)" fill="#1b1720"><path d="M14 1c2 7-5 7-3 12 3-1 5-3 6-6 2 3 5 7 3 11a9 9 0 0 1-16-1c-2-5 3-8 5-10-1 5 1 4 2 2 1-2 2-5 3-8z"/></g></g>
  <g transform="translate(532 104)"><circle r="26" fill="#79af80" opacity=".28" filter="url(#ta-soft)"/><circle r="15" fill="#79af80" stroke="#00000066" stroke-width="1.5"/><g transform="translate(-9 -9) scale(.75)" fill="#1b1720"><path d="M12 1 5 8h3l-6 7h8v5H6v3h12v-3h-4v-5h8l-6-7h3z"/></g></g>
  <g transform="translate(540 246)"><path d="M0 -13 11 -6 11 7 0 14 -11 7 -11 -6z" fill="#b8312f"/><path d="M0 -13 11 -6 0 1 -11 -6z" fill="#d8504a"/><text x="0" y="9" font-size="9" font-weight="700" text-anchor="middle" fill="#fff" font-family="Outfit,sans-serif">40</text></g>
  <g transform="translate(212 186)"><circle cx="0" cy="-20" r="14" fill="#ffcf7a" opacity=".35" filter="url(#ta-soft)"/><rect x="-4" y="-12" width="8" height="18" rx="2" fill="#efe3c4"/><path d="M0 -22c3 4 3 7 0 9-3-2-3-5 0-9z" fill="#ffd27a"/></g>
  <g transform="translate(380 306)"><ellipse rx="70" ry="22" fill="url(#ta-me)"/><circle r="17" fill="#1a1408" stroke="#f2b54c" stroke-width="2.5"/><text y="5" font-size="13" font-weight="800" text-anchor="middle" fill="#ffe2a0" font-family="Outfit,sans-serif">1</text></g>
  <g transform="translate(92 206)"><ellipse rx="46" ry="26" fill="url(#ta-bot)"/><circle r="16" fill="#0d1a2c" stroke="#59b5ff" stroke-width="2"/><rect x="-7" y="-5" width="14" height="10" rx="3" fill="none" stroke="#9fd4ff" stroke-width="1.6"/><circle cx="-3" cy="0" r="1.4" fill="#9fd4ff"/><circle cx="3" cy="0" r="1.4" fill="#9fd4ff"/><line x1="0" y1="-5" x2="0" y2="-9" stroke="#9fd4ff" stroke-width="1.6"/></g>
  <g transform="translate(380 116)"><circle r="16" fill="#14141c" stroke="#ffffff70" stroke-width="2"/><circle cy="-4" r="4" fill="#ffffffb0"/><path d="M-8 9c1-6 15-6 16 0" fill="#ffffffb0"/></g>
  <g transform="translate(668 206)"><circle r="16" fill="#00000050" stroke="#ffffff60" stroke-width="2" stroke-dasharray="4 4"/><path d="M-6 0h12M0 -6v12" stroke="#ffffff90" stroke-width="2"/></g>
  </g>
  <linearGradient id="ta-veil" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#07060c" stop-opacity=".97"/><stop offset=".4" stop-color="#07060c" stop-opacity=".78"/><stop offset=".62" stop-color="#07060c" stop-opacity=".1"/><stop offset=".75" stop-color="#07060c" stop-opacity="0"/></linearGradient>
  <rect width="760" height="330" fill="#000" opacity=".16"/>
  <rect width="760" height="330" fill="url(#ta-veil)"/>
</svg>`;
