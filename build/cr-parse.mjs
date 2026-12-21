// Analyse du fichier texte des Règles complètes de Magic (Comprehensive Rules, Wizards of the Coast).
// Structure attendue :
//   Introduction … Contents … (table des matières)
//   1. Game Concepts            ← section
//   100. General                ← chapitre
//   100.1. These Magic rules…   ← règle
//   100.1a A two-player game…   ← sous-règle
//   Example: …                  ← exemple rattaché à la règle précédente
//   Glossary                    ← terme, définition, ligne vide…
//   Credits

export function parseCR(raw) {
  const text = String(raw).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ');
  const lines = text.split('\n').map((l) => l.replace(/\s+$/, ''));
  const indexes = (re) => lines.reduce((acc, l, i) => (re.test(l.trim()) ? (acc.push(i), acc) : acc), []);

  const firstSection = indexes(/^1\.\s+Game Concepts$/i);
  const glossaryIdx = indexes(/^Glossary$/i);
  const creditsIdx = indexes(/^Credits$/i);
  const bodyStart = firstSection.length > 1 ? firstSection[1] : firstSection[0];
  if (bodyStart == null) throw new Error('Début des règles introuvable (« 1. Game Concepts »).');
  const glossaryStart = glossaryIdx.filter((i) => i > bodyStart).at(-1) ?? lines.length;
  const creditsStart = creditsIdx.filter((i) => i > glossaryStart).at(-1) ?? lines.length;

  const effective = (text.match(/effective as of ([A-Z][a-z]+ \d{1,2}, \d{4})/) || [])[1] || null;

  // Introduction : paragraphes avant la table des matières
  const contentsIdx = indexes(/^Contents$/i)[0] ?? firstSection[0] ?? 0;
  const intro = lines.slice(0, contentsIdx).join('\n').split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);

  const sections = [];
  const rules = {};
  let section = null;
  let last = null;
  for (let i = bodyStart; i < glossaryStart; i++) {
    const l = lines[i].trim();
    if (!l) continue;
    let m;
    if ((m = l.match(/^(\d)\.\s+(.+)$/))) {
      section = { n: m[1], title: m[2], chapters: [] };
      sections.push(section);
      last = null;
      continue;
    }
    if ((m = l.match(/^(\d{3})\.\s+(.+)$/))) {
      section?.chapters.push({ n: m[1], title: m[2] });
      rules[m[1]] ||= [];
      last = null;
      continue;
    }
    if ((m = l.match(/^(\d{3}\.\d+[a-z]?)\.?\s+(.*)$/))) {
      last = { id: m[1], t: m[2] };
      (rules[m[1].slice(0, 3)] ||= []).push(last);
      continue;
    }
    if (last && /^Example:/i.test(l)) { (last.ex ||= []).push(l.replace(/^Example:\s*/i, '')); continue; }
    if (last) {
      if (last.ex) last.ex[last.ex.length - 1] += '\n' + l;
      else last.t += '\n' + l;
    }
  }

  const glossary = [];
  const block = [];
  const flush = () => {
    if (block.length >= 2) glossary.push({ term: block[0], def: block.slice(1).join('\n') });
    block.length = 0;
  };
  for (let i = glossaryStart + 1; i < creditsStart; i++) {
    const l = lines[i].trim();
    if (!l) flush(); else block.push(l);
  }
  flush();

  const count = Object.values(rules).reduce((s, r) => s + r.length, 0);
  return { effective, intro, sections, rules, glossary, count };
}
