import { build } from 'esbuild'
import { readdirSync, readFileSync, cpSync } from 'node:fs'
import { extname } from 'node:path'

// Bundle the Vite output so the deployed worker needs only a database binding.
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml' }
const files = {}
for (const name of readdirSync('dist/client', { recursive: true })) {
  const type = types[extname(name)]
  if (type) files['/' + name.replaceAll('\\', '/')] = [type, readFileSync('dist/client/' + name, 'base64')]
}
await build({
  entryPoints: ['server/worker.js'], bundle: true, format: 'esm', outfile: 'dist/server/index.js',
  plugins: [{
    name: 'assets',
    setup(build) {
      build.onResolve({ filter: /^virtual:assets$/ }, () => ({ path: 'assets', namespace: 'leafnote' }))
      build.onLoad({ filter: /.*/, namespace: 'leafnote' }, () => ({ loader: 'json', contents: JSON.stringify(files) }))
    }
  }]
})
cpSync('.openai/hosting.json', 'dist/.openai/hosting.json')
cpSync('drizzle', 'dist/.openai/drizzle', { recursive: true })
