/**
 * 글을 [보통, 찾은 낱말, 보통, …] 조각으로 나눈다. 여러 낱말 중 먼저 나오는 것부터, 같은 자리면 긴 것부터 칠한다.
 * ignoreCase: 영문 대소문자를 가리지 않고 찾는다(기록에서 찾기). 조각의 글자는 원래 글 그대로다.
 */
export function splitByTerms(text: string, terms: string[], ignoreCase = false): { part: string; hit: boolean }[] {
  // 소문자로 바꿔도 글자 수가 같을 때만 대소문자를 가리지 않는다(자리가 어긋나지 않게).
  const fold = ignoreCase && text.toLowerCase().length === text.length;
  const hay = fold ? text.toLowerCase() : text;
  const words = terms.filter(Boolean).map((w) => (fold ? w.toLowerCase() : w));
  if (words.length === 0) return [{ part: text, hit: false }];
  const out: { part: string; hit: boolean }[] = [];
  let i = 0;
  while (i < text.length) {
    let at = -1;
    let word = '';
    for (const w of words) {
      const j = hay.indexOf(w, i);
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
    out.push({ part: text.slice(at, at + word.length), hit: true });
    i = at + word.length;
  }
  return out;
}
