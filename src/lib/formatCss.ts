/** One rule per line, declarations indented. Purely cosmetic: the browser reads it the same. */
export function formatCss(css: string): string {
  if (css.includes('\n')) return css // already formatted by a person: leave it alone
  return css
    .replace(/\s*\{\s*/g, ' {\n  ')
    .replace(/;\s*(?=[^\s}])/g, ';\n  ')
    .replace(/;?\s*\}\s*/g, ';\n}\n\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
