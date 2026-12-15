import { existsSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Serves netlify/functions/<name>.ts at /.netlify/functions/<name> during `npm run dev`, as Netlify
 * does in production, so checkout works locally with the Midtrans sandbox keys from .env.local.
 */
function netlifyFunctionsDev(): Plugin {
  return {
    name: 'netlify-functions-dev',
    apply: 'serve',
    configureServer(server) {
      const { root, envDir, mode } = server.config;
      Object.assign(process.env, loadEnv(mode, envDir || root, 'MIDTRANS_'));

      server.middlewares.use('/.netlify/functions', async (req, res, next) => {
        const name = /^\/([a-z0-9-]+)(?:[?#]|$)/.exec(req.url ?? '')?.[1];
        const file = name ? path.join(root, 'netlify/functions', `${name}.ts`) : '';
        if (!name || !existsSync(file)) {
          next();
          return;
        }
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(chunk as Buffer);
          }
          const method = req.method ?? 'GET';
          const request = new Request(new URL(req.originalUrl ?? req.url ?? '/', `http://${req.headers.host}`), {
            method,
            headers: { 'content-type': req.headers['content-type'] ?? '' },
            body: method === 'GET' || method === 'HEAD' ? undefined : Buffer.concat(chunks),
          });
          const handler = (await server.ssrLoadModule(file)).default as (request: Request) => Promise<Response>;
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
