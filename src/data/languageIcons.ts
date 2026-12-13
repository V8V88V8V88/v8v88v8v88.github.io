import { iconSvg } from './icons';
import {
  siC,
  siCplusplus,
  siCss,
  siGnubash,
  siGo,
  siGodotengine,
  siGtk,
  siHtml5,
  siJavascript,
  siJupyter,
  siLinux,
  siPython,
  siRust,
  siSvelte,
  siTypescript,
} from 'simple-icons';

export interface LanguageMeta {
  name: string;
  color: string;
  svg: string;
}

export function getLanguageMeta(language: string | null): LanguageMeta {
  const lang = (language || '').toLowerCase().trim();

  // Rust: Official Rust Foundation rust orange gear logo
  if (lang === 'rust' || lang === 'rs') {
    return {
      name: 'Rust',
      color: '#D34516',
      svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#D34516" d="${siRust.path}"/></svg>`,
    };
  }

  // TypeScript: Official Microsoft TypeScript blue square with white TS
  if (lang === 'typescript' || lang === 'ts') {
    return {
      name: 'TypeScript',
      color: '#3178C6',
      svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#3178C6" d="${siTypescript.path}"/></svg>`,
    };
  }

  // JavaScript: Official JavaScript yellow square with dark gray JS
  if (lang === 'javascript' || lang === 'js') {
    return {
      name: 'JavaScript',
      color: '#F7DF1E',
      svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#F7DF1E" d="${siJavascript.path}"/></svg>`,
    };
  }

  // Python: Official dual-color Python Software Foundation (PSF) logo
  // Blue top snake: #387EB8, Yellow bottom snake: #FFD43B
  if (lang === 'python' || lang === 'py') {
    return {
      name: 'Python',
      color: '#387EB8',
      svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#387EB8" d="${siPython.path}"/></svg>`,
    };
  }

  // HTML: Official W3C HTML5 two-tone orange shield with white 5
  if (lang === 'html' || lang === 'html5') {
    return {
      name: 'HTML',
      color: '#E34F26',
      svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#E34F26" d="${siHtml5.path}"/></svg>`,
    };
  }

  // CSS: Official W3C CSS3 two-tone blue shield with white 3
  if (lang === 'css' || lang === 'css3') {
    return {
      name: 'CSS',
      color: '#1572B6',
      svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#1572B6" d="${siCss.path}"/></svg>`,
    };
  }

  // C++: Official Standard C++ Foundation ISO blue shield with white C++
  if (lang === 'c++' || lang === 'cpp' || lang === 'c/c++') {
    return {
      name: 'C++',
      color: '#00599C',
      svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#00599C" d="${siCplusplus.path}"/></svg>`,
    };
  }

  // C: Official C language slate-blue
  if (lang === 'c') {
    return {
      name: 'C',
      color: '#A8B9CC',
      svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#A8B9CC" d="${siC.path}"/></svg>`,
    };
  }

  // Shell/Bash: Official GNU Bash dark terminal with green prompt
  if (lang === 'shell' || lang === 'bash' || lang === 'sh' || lang === 'zsh') {
    return {
      name: 'Shell',
      color: '#4EAA25',
      svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#4EAA25" d="${siGnubash.path}"/></svg>`,
    };
  }

  // Go: Official Go brand cyan logo
  if (lang === 'go' || lang === 'golang') {
    return {
      name: 'Go',
      color: '#00ADD8',
      svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#00ADD8" d="${siGo.path}"/></svg>`,
    };
  }

  // GDScript/Godot: Official Godot Engine blue robot head with white eyes
  if (lang === 'gdscript' || lang === 'godot') {
    return {
      name: 'GDScript',
      color: '#478CBF',
      svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#478CBF" d="${siGodotengine.path}"/></svg>`,
    };
  }

  // Jupyter: Official Project Jupyter orange (#F37626) & slate (#989798)
  if (lang === 'jupyter notebook' || lang === 'jupyter' || lang === 'ipynb') {
    return {
      name: 'Jupyter',
      color: '#F37626',
      svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#F37626" d="${siJupyter.path}"/></svg>`,
    };
  }

  // Svelte: Official Svelte orange-red logo with white S
  if (lang === 'svelte') {
    return {
      name: 'Svelte',
      color: '#FF3E00',
      svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#FF3E00" d="${siSvelte.path}"/></svg>`,
    };
  }

  // GTK: Official GTK logo
  if (lang === 'gtk') {
    return {
      name: 'GTK',
      color: '#7FE719',
      svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#7FE719" d="${siGtk.path}"/></svg>`,
    };
  }

  // Linux: Official Linux Tux logo
  if (lang === 'linux') {
    return {
      name: 'Linux',
      color: '#FCC624',
      svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#FCC624" d="${siLinux.path}"/></svg>`,
    };
  }

  // Fallback: neutral code mark; CSS switches it between white and black.
  return {
    name: language || 'Code',
    color: '#F5F5F7',
    svg: iconSvg('fas fa-code').replace('<svg ', '<svg fill="currentColor" '),
  };
}
