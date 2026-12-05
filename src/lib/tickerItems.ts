import { getCollection } from 'astro:content';

export interface TickerItem {
  href: string;
  title: string;
}

// Shared ticker pool, identical on every page that shows it: the 8 newest
// articles for a given lang.
export async function getTickerItems(lang: 'fi' | 'en'): Promise<TickerItem[]> {
  // Articles only (8 newest). Pikauutiset used to be mixed in, but the
  // homepage now shows them in the "Lyhyesti / In Brief" box right below the
  // ticker, so the same headlines appeared twice above the fold.
  const articles = (await getCollection('articles', (entry) =>
    entry.id.startsWith(`${lang}/`) && !entry.data.draft
  )).sort((a, b) => b.data.date.getTime() - a.data.date.getTime());

  const slugFor = (a: (typeof articles)[number]) =>
    lang === 'fi'
      ? `/fi/aikakone/${a.id.replace(/^fi\//, '')}`
      : `/en/time-machine/${a.id.replace(/^en\//, '')}`;

  return articles.slice(0, 8).map((a) => ({ href: slugFor(a), title: a.data.title }));
}
