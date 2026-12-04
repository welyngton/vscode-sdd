// Estimativa didática de tokens. Modelos reais usam tokenizadores BPE próprios
// (cada modelo divide o texto de um jeito). Aqui usamos uma aproximação visual:
// palavras curtas = 1 token, palavras longas são quebradas em pedaços de ~4 caracteres,
// pontuação e espaços contam separadamente. Em média dá ~1 token a cada 3,5–4 caracteres,
// parecido com o que acontece em português nos tokenizadores reais.

export function tokenize(text: string): string[] {
  const out: string[] = [];
  const re = /(\s+|[A-Za-zÀ-ÿ]+|\d+|[^\sA-Za-zÀ-ÿ\d])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const piece = m[0];
    if (/^\s+$/.test(piece)) {
      // espaços normalmente grudam no token seguinte; quebras de linha contam
      const nl = (piece.match(/\n/g) ?? []).length;
      for (let i = 0; i < nl; i++) out.push('\n');
      if (!nl) out.push(piece);
      continue;
    }
    if (/^\d+$/.test(piece)) {
      for (let i = 0; i < piece.length; i += 3) out.push(piece.slice(i, i + 3));
      continue;
    }
    if (piece.length <= 6) {
      out.push(piece);
      continue;
    }
    for (let i = 0; i < piece.length; i += 4) out.push(piece.slice(i, i + 4));
  }
  // junta espaço simples com o token seguinte (como o BPE faz)
  const merged: string[] = [];
  for (let i = 0; i < out.length; i++) {
    if (out[i] === ' ' && i + 1 < out.length && out[i + 1] !== '\n') {
      merged.push(' ' + out[i + 1]);
      i++;
    } else merged.push(out[i]);
  }
  return merged;
}

export function countTokens(text: string): number {
  if (!text) return 0;
  return tokenize(text).length;
}

export function formatTps(tps: number) {
  if (!isFinite(tps)) return '–';
  return tps >= 100 ? tps.toFixed(0) : tps.toFixed(1);
}
