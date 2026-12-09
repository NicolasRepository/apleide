import type { MetadataRoute } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://apleide.vercel.app';

const publicRoutes = [
  '/',
  '/sobre',
  '/novidades',
  '/contato',
  '/termos',
  '/privacidade',
  '/cookies',
  '/login',
  '/cadastro',
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return publicRoutes.map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified,
  }));
}
