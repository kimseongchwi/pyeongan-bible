/** 글을 [보통, 찾은 낱말, 보통, …] 조각으로 나눈다. 여러 낱말 중 먼저 나오는 것부터, 같은 자리면 긴 것부터 칠한다. */
export function splitByTerms(text: string, terms: string[]): { part: string; hit: boolean }[] {
  const words = terms.filter(Boolean);
  if (words.length === 0) return [{ part: text, hit: false }];
  const out: { part: string; hit: boolean }[] = [];
  let i = 0;
  while (i < text.length) {
    let at = -1;
    let word = '';
    for (const w of words) {
      const j = text.indexOf(w, i);
      if (j >= 0 && (at < 0 || j < at || (j === at && w.length > word.length))) {
        at = j;
        word = w;
      }
    }
    if (at < 0) {
      out.push({ part: text.slice(i), hit: false });
      break;
    }
    if (at > i) out.push({ part: text.slice(i, at), hit: false });
    out.push({ part: word, hit: true });
    i = at + word.length;
  }
  return out;
}
