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
  search:wrap('<circle cx="7" cy="7" r="4.8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m11 11 3.5 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
  up:wrap('<path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'),
  down:wrap('<path d="M8 3v10M3.5 8.5 8 13l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'),
  close:wrap('<path d="m3.5 3.5 9 9m0-9-9 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
};
/* Board glyph: 28 px rounded square in ink, 2 by 2 cells with 2 px gaps, top left in signal, others panel at 35%. */
export const glyph=(size=28)=>`<svg class="ui-glyph" viewBox="0 0 28 28" width="${size}" height="${size}" aria-hidden="true" focusable="false"><rect width="28" height="28" rx="6" fill="var(--ink)"/><rect x="5" y="5" width="8" height="8" rx="1.5" fill="var(--signal)"/><rect x="15" y="5" width="8" height="8" rx="1.5" fill="var(--panel)" fill-opacity=".35"/><rect x="5" y="15" width="8" height="8" rx="1.5" fill="var(--panel)" fill-opacity=".35"/><rect x="15" y="15" width="8" height="8" rx="1.5" fill="var(--panel)" fill-opacity=".35"/></svg>`;
/* Favicon version as a data URI (fixed colours, no CSS variables). */
export const FAVICON="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28"><rect width="28" height="28" rx="6" fill="#0F1C2E"/><rect x="5" y="5" width="8" height="8" rx="1.5" fill="#4FC3D9"/><rect x="15" y="5" width="8" height="8" rx="1.5" fill="#fff" fill-opacity=".35"/><rect x="5" y="15" width="8" height="8" rx="1.5" fill="#fff" fill-opacity=".35"/><rect x="15" y="15" width="8" height="8" rx="1.5" fill="#fff" fill-opacity=".35"/></svg>');
