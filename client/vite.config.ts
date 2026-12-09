import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const API = 'http://localhost:5181'

/**
 * In production the server writes the current site content into each page.
 * This does the same in development, so edits made in the admin panel show
 * on reload here too. Without the server running, the built-in content shows.
 */
function siteContent(): Plugin {
  return {
    name: 'veena-site-content',
    apply: 'serve',
    async transformIndexHtml(html) {
      try {
        const res = await fetch(`${API}/api/content`, { signal: AbortSignal.timeout(1500) })
        if (!res.ok) return html
        const json = await res.text()
        return html.replace('</head>', `<script id="site-content" type="application/json">${json}</script></head>`)
      } catch {
        return html
      }
    },
  }
}

// The two typefaces seen first on every page. Preloading them lets the
// browser fetch them alongside the CSS instead of after it.
const PRELOAD_FONTS = [/archivo-latin-wdth-normal-.*\.woff2$/, /bodoni-moda-latin-opsz-normal-.*\.woff2$/]

function preloadFonts(): Plugin {
  return {
    name: 'veena-preload-fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const files = Object.keys(ctx.bundle ?? {}).filter((f) => PRELOAD_FONTS.some((re) => re.test(f)))
        return files.map((f) => ({
          tag: 'link',
          attrs: { rel: 'preload', href: `/${f}`, as: 'font', type: 'font/woff2', crossorigin: '' },
          injectTo: 'head' as const,
        }))
      },
    },
  }
}

/**
 * Brotli and gzip copies of every script and stylesheet, made once at build
 * time at the highest compression, so the server sends them without
 * compressing on each request.
 */
function precompress(): Plugin {
  const TEXT = /\.(js|css|svg|json|txt|xml)$/
  let outDir = ''
  return {
    name: 'veena-precompress',
    apply: (_config, env) => env.command === 'build' && !env.isSsrBuild,
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    async closeBundle() {
      const files = (await readdir(outDir, { recursive: true })).filter((f) => TEXT.test(f) && !f.includes('.vite'))
      for (const file of files) {
        const full = path.join(outDir, file)
        const data = await readFile(full)
        if (data.length < 1024) continue
        await writeFile(`${full}.br`, brotliCompressSync(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }))
        await writeFile(`${full}.gz`, gzipSync(data, { level: 9 }))
      }
    },
  }
}

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss(), siteContent(), preloadFonts(), precompress()],
  server: {
    port: 5180,
    strictPort: true,
    // The content and enquiry rules in ../shared are imported by both client and server.
    fs: { allow: ['..'] },
    proxy: { '/api': API },
  },
  // The server renderer is one self-contained file, so production needs no
  // client dependencies installed next to the server.
  ssr: { noExternal: true },
  // Bundled libraries pick their production build at runtime from NODE_ENV;
  // fixing it here drops the development builds from the server bundle.
  define: isSsrBuild ? { 'process.env.NODE_ENV': JSON.stringify('production') } : {},
  build: isSsrBuild
    ? {
        outDir: 'dist-ssr',
        emptyOutDir: true,
        copyPublicDir: false,
        // One file, so the server can reload it whole after a rebuild.
        rolldownOptions: { output: { codeSplitting: false } },
      }
    : {
        // Lets the server find each page's code, to preload it with the page.
        manifest: true,
        rolldownOptions: {
          output: {
            // Libraries change rarely; keeping them out of the site's own code
            // means a content or design update does not re-download them.
            codeSplitting: {
              groups: [
                { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler|cookie|set-cookie-parser)[\\/]/ },
                { name: 'motion', test: /node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)[\\/]/ },
                { name: 'gsap', test: /node_modules[\\/](gsap|lenis)[\\/]/ },
              ],
            },
          },
        },
      },
}))
