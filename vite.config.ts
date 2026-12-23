import { randomUUID } from 'node:crypto';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

interface FunctionModule {
  default: (request: Request) => Promise<Response>;
  config?: { path?: string };
}

/**
 * Netlify gives deployed functions a Blobs store. Locally, a Blobs server keeps reviews and messages
 * in .netlify/blobs-serve between restarts. Started on the first function call.
 */
function localBlobs(server: ViteDevServer): () => Promise<void> {
  let started: Promise<void> | null = null;
  return () =>
    (started ??= (async () => {
      const { BlobsServer } = await import('@netlify/blobs/server');
      const token = randomUUID();
      const blobs = new BlobsServer({ directory: path.join(server.config.root, '.netlify/blobs-serve'), token });
      const { port } = await blobs.start();
      server.httpServer?.once('close', () => void blobs.stop());
      const url = `http://localhost:${port}`;
      const context = { edgeURL: url, uncachedEdgeURL: url, siteID: 'local', token };
      process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify(context)).toString('base64');
    })());
}

/**
 * Serves netlify/functions/*.ts during `npm run dev` as Netlify does in production: at the function's
 * `config.path` when it sets one (the /api/… feedback functions), otherwise at /.netlify/functions/<name>.
 * So checkout works locally with the Midtrans sandbox keys from .env.local, and reviews, contact
 * messages and the /studio admin page (STUDIO_ADMIN_PASSWORD) work against the local Blobs server.
 */
function netlifyFunctionsDev(): Plugin {
  return {
    name: 'netlify-functions-dev',
    apply: 'serve',
    configureServer(server) {
      const { root, envDir, mode } = server.config;
      Object.assign(process.env, loadEnv(mode, envDir || root, ['MIDTRANS_', 'STUDIO_']));
      const functionsDir = path.join(root, 'netlify/functions');
      const startBlobs = localBlobs(server);

      async function findFunction(pathname: string): Promise<FunctionModule | null> {
        for (const file of readdirSync(functionsDir).filter((name) => name.endsWith('.ts'))) {
          const module = (await server.ssrLoadModule(path.join(functionsDir, file))) as FunctionModule;
          const matches = module.config?.path
            ? module.config.path === pathname
            : pathname === `/.netlify/functions/${file.slice(0, -'.ts'.length)}`;
          if (matches) {
            return module;
          }
        }
        return null;
      }

      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.originalUrl ?? req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
        if (!url.pathname.startsWith('/.netlify/functions/') && !url.pathname.startsWith('/api/')) {
          next();
          return;
        }
        try {
          const handler = (await findFunction(url.pathname))?.default;
          if (!handler) {
            next();
            return;
          }
          await startBlobs();
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(chunk as Buffer);
          }
          const method = req.method ?? 'GET';
          const headers = new Headers();
          for (const name of ['content-type', 'authorization']) {
            const value = req.headers[name];
            if (typeof value === 'string') {
              headers.set(name, value);
            }
          }
          const request = new Request(url, {
            method,
            headers,
            body: method === 'GET' || method === 'HEAD' ? undefined : Buffer.concat(chunks),
          });
          const response = await handler(request);
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (error) {
          next(error);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), netlifyFunctionsDev()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
});
