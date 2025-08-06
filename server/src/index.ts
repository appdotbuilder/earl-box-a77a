
import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import cors from 'cors';
import superjson from 'superjson';

import { uploadFileInputSchema, getFileInputSchema } from './schema';
import { uploadFile } from './handlers/upload_file';
import { getFile } from './handlers/get_file';
import { getFileCount } from './handlers/get_file_count';

export interface Context {
  req: {
    headers: {
      host?: string;
      'x-forwarded-proto'?: string;
    };
  };
}

const t = initTRPC.context<Context>().create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),
  
  uploadFile: publicProcedure
    .input(uploadFileInputSchema)
    .mutation(({ input, ctx }) => uploadFile(input, ctx)),
  
  getFile: publicProcedure
    .input(getFileInputSchema)
    .query(({ input }) => getFile(input)),
  
  getFileCount: publicProcedure
    .query(() => getFileCount()),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext({ req }) {
      return { req: { headers: req.headers } };
    },
  });
  server.listen(port);
  console.log(`Earl Box TRPC server listening at port: ${port}`);
}

start();
