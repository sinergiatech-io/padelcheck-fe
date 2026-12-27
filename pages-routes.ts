import ts from 'typescript'

// Read the JSX route tree without importing browser-only pages into the build.
export function pagesRewrites(source: string, routes: Record<string, string>, production: boolean) {
  const file = ts.createSourceFile('routes.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const paths = new Set<string>()

  function value(node: ts.Expression): string {
    if (ts.isStringLiteralLike(node)) return node.text
    if (ts.isPropertyAccessExpression(node) && node.expression.getText(file) === 'ROUTES') {
      const path = routes[node.name.text]
      if (path) return path
    }
    if (ts.isTemplateExpression(node)) {
      return node.head.text + node.templateSpans.map(span => value(span.expression) + span.literal.text).join('')
    }
    throw new Error('Unsupported route for Pages: ' + node.getText(file))
  }

  function visit(node: ts.Node, parent: string) {
    const tag = ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : null
    if (tag?.tagName.getText(file) === 'Route') {
      const attr = tag.attributes.properties.find((a): a is ts.JsxAttribute =>
        ts.isJsxAttribute(a) && a.name.getText(file) === 'path')
      if (attr) {
        const init = attr.initializer
        const expr = init && ts.isJsxExpression(init) ? init.expression : init
        if (!expr || !ts.isExpression(expr)) throw new Error('Missing route path')
        const path = value(expr)
        if (path === '*') return
        parent = path.startsWith('/') ? path : parent + '/' + path
        if (parent.endsWith('/*')) paths.add(parent.slice(0, -2))
        paths.add(parent)
      }
    }
    ts.forEachChild(node, child => visit(child, parent))
  }
  visit(file, '')
  if (!paths.delete('/') || !paths.has('/pricing')) throw new Error('Missing public routes')
  if (production) paths.delete('/pricing')
  const rules = [...paths].flatMap(path => path.endsWith('*') ? [path] : [path, path + '/'])
  if (rules.filter(path => /[:*]/.test(path)).length > 100) throw new Error('Pages dynamic redirect limit exceeded')
  // Pages treats rules after the first wildcard as dynamic. Keep literals first.
  const dynamic = (path: string) => Number(/[:*]/.test(path))
  return rules.sort((a, b) => dynamic(a) - dynamic(b)).map(path => path + ' /_app 200\n').join('')
}
