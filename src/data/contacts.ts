export interface Contact {
  id: string;
  icon: string;
  label: string;
  url: string;
  rel?: string;
  buttonText?: string;
  showOnIndex?: boolean;
  showOnContact?: boolean;
  terminalOnly?: boolean;
}

export const contacts: Contact[] = [
  { id: 'email', icon: 'fas fa-envelope', label: 'Email', url: 'mailto:v8v88v8v88@protonmail.com', buttonText: 'Send Email', showOnIndex: false, showOnContact: true },
  { id: 'github', icon: 'fab fa-github', label: 'GitHub', url: 'https://github.com/v8v88v8v88', buttonText: 'View Profile', showOnIndex: true, showOnContact: true },
  { id: 'telegram', icon: 'fab fa-telegram', label: 'Telegram', url: 'https://t.me/V8V88V8V88', buttonText: 'Message Me', showOnIndex: true, showOnContact: true },
  { id: 'youtube', icon: 'fab fa-youtube', label: 'YouTube', url: 'https://www.youtube.com/c/MagicalV8', buttonText: 'Subscribe', showOnIndex: true, showOnContact: true },
  { id: 'instagram', icon: 'fab fa-instagram', label: 'Instagram', url: 'https://www.instagram.com/v8v88v8v88', showOnIndex: true, showOnContact: true },
  { id: 'twitter', icon: 'fab fa-x-twitter', label: 'X', url: 'https://x.com/v8v88v8v88', buttonText: 'Follow', showOnIndex: true, showOnContact: true },
  { id: 'linkedin', icon: 'fab fa-linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/v8v88v8v88/', buttonText: 'Connect', showOnIndex: true, showOnContact: true },
  { id: 'website', icon: 'fas fa-globe', label: 'Website', url: 'https://v8v88v8v88.com', showOnIndex: true, showOnContact: false },
  { id: 'envs', icon: '', label: 'envs', url: 'https://v8v88v8v88.envs.net/', showOnIndex: false, showOnContact: false, terminalOnly: true },
  { id: 'gemini', icon: '', label: 'Gemini', url: 'gemini://envs.net/~v8v88v8v88/', showOnIndex: false, showOnContact: false, terminalOnly: true },
  { id: 'gopher', icon: '', label: 'Gopher', url: 'gopher://envs.net/1/~v8v88v8v88', showOnIndex: false, showOnContact: false, terminalOnly: true },
];

export const indexContacts = contacts.filter((c) => c.showOnIndex !== false);
export const contactPageContacts = contacts.filter((c) => c.showOnContact !== false);
export const terminalContacts = contacts.filter((c) => c.showOnContact !== false || c.terminalOnly);

export function getSameAsUrls(): string[] {
  return contacts.filter((c) => c.url.startsWith('http')).map((c) => c.url);
}

// `cat contact.json` in the contact-page terminal: every contact the page's
// dock shows (YouTube is left out there too), keyed by label, each value a link.
export function getTerminalContactJson(): string {
  const shown = terminalContacts.filter((c) => c.id !== 'youtube');
  const lines = shown.map((c, i) => {
    const isMail = c.url.startsWith('mailto:');
    const text = isMail
      ? c.url.slice('mailto:'.length)
      : c.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    const attrs = isMail || /^(gemini|gopher):/.test(c.url) ? '' : ' target="_blank" rel="noopener noreferrer"';
    const key = `"${c.label.toLowerCase()}":`;
    const comma = i < shown.length - 1 ? ',' : '';
    return `  ${key} "<a href="${c.url}"${attrs} class="terminal-link">${text}</a>"${comma}`;
  });
  return `{\n${lines.join('\n')}\n}`;
}
