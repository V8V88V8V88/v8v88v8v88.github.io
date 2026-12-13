export function hostOf(link: string): string {
  try {
    return new URL(link).hostname.replace(/^www\./, '');
  } catch {
    return link;
  }
}

interface DialogProject {
  name: string;
  description: string;
  url: string;
  homepage?: string | null;
  language?: string;
  stars?: number;
  category?: string;
  image?: string | null;
  width?: number;
  height?: number;
}

export function projectDialogData(p: DialogProject): Record<string, string | number | undefined> {
  return {
    'data-project': '',
    'data-name': p.name,
    'data-description': p.description,
    'data-url': p.url,
    'data-homepage': p.homepage || undefined,
    'data-host': p.homepage ? hostOf(p.homepage) : undefined,
    'data-language': p.language && p.language !== 'Unknown' ? p.language : undefined,
    'data-stars': p.stars && p.stars > 0 ? p.stars : undefined,
    'data-category': p.category,
    'data-full': p.image || undefined,
    'data-fw': p.image ? p.width : undefined,
    'data-fh': p.image ? p.height : undefined,
  };
}
