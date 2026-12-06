import { nodeProfilingIntegration } from "@sentry/profiling-node";
import { env } from "./lib/env.js";
import { Sentry } from "./lib/sentry.js";

if (env.SENTRY_DSN)
  Sentry.init({
    dsn: env.SENTRY_DSN,
    integrations: [Sentry.httpIntegration(), nodeProfilingIntegration()],
    tracesSampleRate: 1.0
  });
