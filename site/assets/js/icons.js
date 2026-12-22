/* Inline SVG icons (no dependencies). All use currentColor and are decorative: the word beside them carries the meaning. */
const wrap=(body,vb="0 0 16 16")=>`<svg viewBox="${vb}" width="16" height="16" aria-hidden="true" focusable="false">${body}</svg>`;
export const ICONS={
  info:wrap('<circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="4.6" r="1" fill="currentColor"/><path d="M8 7v4.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'),
  check:wrap('<path d="m3 8.5 3.2 3.2L13 4.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
  half:wrap('<circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 1.8a6.2 6.2 0 0 1 0 12.4z" fill="currentColor"/>'),
  alert:wrap('<path d="M8 1.8 15 14H1z" fill="currentColor"/><path d="M8 6v4" stroke="var(--ic-cut,var(--panel))" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="12" r=".9" fill="var(--ic-cut,var(--panel))"/>'),
  hollow:wrap('<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/>'),
  diamond:wrap('<path d="M8 1 15 8 8 15 1 8z" fill="currentColor"/>'),
  tri:wrap('<path d="M8 1.8 15 14H1z" fill="currentColor"/>'),
  dot:wrap('<circle cx="8" cy="8" r="6.5" fill="currentColor"/>'),
  plus:wrap('<path d="M8 2.5v11M2.5 8h11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  minus:wrap('<path d="M2.5 8h11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  search:wrap('<circle cx="7" cy="7" r="4.8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m11 11 3.5 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
  up:wrap('<path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'),
  down:wrap('<path d="M8 3v10M3.5 8.5 8 13l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'),
  home:wrap('<path d="M2 7.5 8 2.5l6 5V14h-4v-4H6v4H2z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'),
  shield:wrap('<path d="M8 1.8 13.5 4v4c0 3.2-2.3 5.4-5.5 6.4C4.8 13.4 2.5 11.2 2.5 8V4z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'),
  monitor:wrap('<path d="M1.8 3h12.400v8H1.800zM5.5 14h5M8 11v3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>'),
  more:wrap('<path d="M2.5 4h11M2.5 8h11M2.5 12h11" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'),
  globe:wrap('<circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M1.8 8h12.400M8 1.800c4 4 4 8.4 0 12.400M8 1.800c-4 4-4 8.4 0 12.4" fill="none" stroke="currentColor" stroke-width="1.3"/>'),
  chev:wrap('<path d="m5.5 2.5 5.5 5.5-5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>'),
  close:wrap('<path d="m3.5 3.5 9 9m0-9-9 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
};
/* Board glyph: 28 px rounded square in ink, 2 by 2 cells with 2 px gaps, top left in signal, others panel at 35%. */
export const glyph=(size=28)=>`<svg class="ui-glyph" viewBox="0 0 28 28" width="${size}" height="${size}" aria-hidden="true" focusable="false"><rect width="28" height="28" rx="6" fill="var(--ink)"/><rect x="5" y="5" width="8" height="8" rx="1.5" fill="var(--signal)"/><rect x="15" y="5" width="8" height="8" rx="1.5" fill="var(--panel)" fill-opacity=".35"/><rect x="5" y="15" width="8" height="8" rx="1.5" fill="var(--panel)" fill-opacity=".35"/><rect x="15" y="15" width="8" height="8" rx="1.5" fill="var(--panel)" fill-opacity=".35"/></svg>`;
