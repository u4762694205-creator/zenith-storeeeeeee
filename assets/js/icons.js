/* ==========================================================================
   L'OMBRE — ICÔNES (sprite SVG intégré dans index.html)
   ========================================================================== */

const Icons = {
  PRODUCT_ICONS: [
    'play', 'music', 'tv', 'shield', 'sparkles', 'chart', 'camera', 'graduation', 'cloud',
    'shapes', 'key', 'monitor', 'flame', 'crown', 'gem', 'rocket', 'box', 'headphones'
  ],

  svg(name, cls = 'ic') {
    const safe = String(name || 'box').replace(/[^a-z0-9-]/gi, '');
    return `<svg class="${cls}" aria-hidden="true"><use href="#i-${safe}"/></svg>`;
  },

  /* Convertit une ancienne valeur (ex : "fa-solid fa-chart-line") ou une clé
     inconnue vers une icône valide du sprite. */
  normalize(name) {
    if (!name) return 'box';
    const raw = String(name).trim();
    if (this.PRODUCT_ICONS.includes(raw)) return raw;
    const s = raw.toLowerCase();
    const map = {
      chart: 'chart', shield: 'shield', camera: 'camera', graduation: 'graduation', cloud: 'cloud',
      shapes: 'shapes', box: 'box', bolt: 'bolt', play: 'play', music: 'music', tv: 'tv',
      key: 'key', gem: 'gem', crown: 'crown', flame: 'flame', rocket: 'rocket',
      sparkle: 'sparkles', star: 'sparkles', monitor: 'monitor', headphone: 'headphones'
    };
    for (const key in map) if (s.includes(key)) return map[key];
    return 'box';
  }
};
