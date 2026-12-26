import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/app', name: 'Rusk', short_name: 'Rusk', description: 'Cook what’s about to go.', start_url: '/app', scope: '/', display: 'standalone', orientation: 'portrait',
    background_color: '#eef1f2', theme_color: '#eef1f2', categories: ['food', 'lifestyle'],
    icons: [
      { src: '/icons/192.png', sizes: '192x192', type: 'image/png' }, { src: '/icons/512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [{ name: 'Shopping list', url: '/app/shop' }, { name: 'My kitchen', url: '/app/kitchen' }],
    screenshots: ['tonight', 'week', 'cook'].map(name => ({ src: `/screens/${name}.webp`, sizes: '780x1688', type: 'image/webp', form_factor: 'narrow' as const })),
  };
}
