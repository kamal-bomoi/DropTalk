import { env } from "./lib/env.js";
import { Sentry } from "./lib/sentry.js";

if (env.SENTRY_DSN)
  Sentry.init({
    dsn: env.SENTRY_DSN,
    integrations: [Sentry.httpIntegration()],
    tracesSampleRate: 1.0,
    attachStacktrace: false,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: {
        request: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
        response: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] }
      },
      httpBodies: [],
      urlQueryParams: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
      genAI: { inputs: false, outputs: false },
      databaseQueryData: false,
      graphQL: { document: false, variables: false },
      queues: false,
      mcp: { inputs: false, outputs: false },
      frameContextLines: 7
    }
  });
