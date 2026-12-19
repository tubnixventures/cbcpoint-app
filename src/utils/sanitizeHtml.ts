const ALLOWED_TAGS = new Set([
  'p', 'br', 'div', 'span', 'b', 'strong', 'i', 'em', 'u', 's', 'strike',
  'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'blockquote', 'pre', 'hr', 'a',
]);

const ALLOWED_STYLES = new Set([
  'color',
  'background-color',
  'text-align',
  'line-height',
  'margin-left',
  'font-weight',
  'font-style',
  'text-decoration',
]);

function cleanStyle(raw: string): string {
  return raw
    .split(';')
    .map((part) => part.trim())
    .filter((part) => {
      const [prop, ...rest] = part.split(':')
      if (!prop || rest.length === 0) return false
      const name = prop.trim().toLowerCase()
      const value = rest.join(':').trim()
      if (!ALLOWED_STYLES.has(name)) return false
      if (/expression|url\s*\(|javascript:/i.test(value)) return false
      return value.length > 0 && value.length < 200
    })
    .join('; ')
}

function cleanNode(node: Node): void {
  const children = Array.from(node.childNodes)
  for (const child of children) {
    if (child.nodeType === Node.COMMENT_NODE) {
      child.remove()
      continue
    }
    if (child.nodeType === Node.TEXT_NODE) continue
    if (child.nodeType !== Node.ELEMENT_NODE) {
      child.remove()
      continue
    }
    const el = child as HTMLElement
    const tag = el.tagName.toLowerCase()
    if (tag === 'font') {
      // Legacy execCommand color output → span.
      const span = document.createElement('span')
      const color = el.getAttribute('color')
      if (color && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color)) {
        span.setAttribute('style', `color: ${color}`)
      }
      while (el.firstChild) span.appendChild(el.firstChild)
      el.replaceWith(span)
      cleanNode(span)
      continue
    }
    if (!ALLOWED_TAGS.has(tag)) {
      // Unwrap: keep children, drop the tag.
      while (el.firstChild) node.insertBefore(el.firstChild, el)
      el.remove()
      continue
    }
    // Strip everything except a safe subset.
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase()
      if (tag === 'a' && name === 'href') {
        const href = attr.value.trim()
        if (!/^(https?:\/\/|mailto:)/i.test(href) || href.length > 2000) el.removeAttribute(attr.name)
        continue
      }
      if (name === 'style') {
        const cleaned = cleanStyle(attr.value)
        if (cleaned) el.setAttribute('style', cleaned)
        else el.removeAttribute('style')
        continue
      }
      el.removeAttribute(attr.name)
    }
    if (tag === 'a') {
      el.setAttribute('target', '_blank')
      el.setAttribute('rel', 'noopener')
    }
    cleanNode(el)
  }
}

/** Allowlist HTML sanitizer for rendering rich-editor output in-app. */
export function sanitizeHtml(dirty: string): string {
  if (!dirty) return ''
  const doc = new DOMParser().parseFromString(`<div>${dirty}</div>`, 'text/html')
  const root = doc.body.firstElementChild
  if (!root) return ''
  cleanNode(root)
  return root.innerHTML
}

/** Plain-text fallback derived from rich HTML (email text part, snippets). */
export function htmlToText(html: string): string {
  if (!html) return ''
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return (doc.body.textContent || '').replace(/\s+\n/g, '\n').trim()
}
