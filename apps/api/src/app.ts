import { OpenAPIHono } from "@hono/zod-openapi";
import { Scalar } from "@scalar/hono-api-reference";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { AppEnv } from "./lib/context";
import { ApiError } from "./lib/errors";
import { log } from "./lib/log";
import { requestContext } from "./middleware/context";
import { csrfGuard, securityHeaders } from "./middleware/security";
import { adminContentRoutes } from "./routes/admin-content";
import { adminMediaRoutes } from "./routes/admin-media";
import { adminSingletonRoutes } from "./routes/admin-singletons";
import { adminSubmissionRoutes } from "./routes/admin-submissions";
import { adminUserRoutes } from "./routes/admin-users";
import { authRoutes } from "./routes/auth";
import { formRoutes } from "./routes/forms";
import { healthRoutes } from "./routes/health";
import { mediaFileRoutes } from "./routes/media-files";
import { previewRoutes, publicRoutes } from "./routes/public";

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof HTTPException) {
    if (error.status === 413) return new ApiError("PAYLOAD_TOO_LARGE", "Request too large");
    if (error.status === 415) return new ApiError("UNSUPPORTED_MEDIA_TYPE", "Send the request body as JSON");
    if (error.status < 500) return new ApiError("BAD_REQUEST", "The request couldn't be read. Check it is valid JSON.");
  }
  if (error instanceof SyntaxError) return new ApiError("BAD_REQUEST", "The request body isn't valid JSON");
  return new ApiError("INTERNAL", "Something went wrong on our side. Please try again.");
}

export function createApp() {
  const app = new OpenAPIHono<AppEnv>();

  app.use("*", securityHeaders);
  app.use("/v1/*", csrfGuard);
  app.use("/v1/*", requestContext);

  for (const routes of [
    healthRoutes,
    authRoutes,
    publicRoutes,
    previewRoutes,
    formRoutes,
    adminContentRoutes,
    adminSingletonRoutes,
    adminMediaRoutes,
    adminSubmissionRoutes,
    adminUserRoutes,
  ]) {
    app.route("/", routes);
  }
  app.route("/", mediaFileRoutes);

  app.openAPIRegistry.registerComponent("securitySchemes", "session", {
    type: "apiKey",
    in: "cookie",
    name: "chg_session",
  });
  app.doc31("/openapi.json", {
    openapi: "3.1.0",
    info: {
      title: "CREATE Hub Ghana API",
      version: "1.0.0",
      description:
        "Backend for the CREATE Hub Ghana website and CMS. Browsers reach it same-origin through web's `/api/v1/*` rewrite. Mutating requests need an allowed `Origin` and a JSON body (multipart for uploads). Errors: `{ error: { code, message, fields? } }`.",
    },
    security: [{ session: [] }],
  });
  app.get("/docs", Scalar({ url: "/openapi.json", pageTitle: "CREATE Hub Ghana API" }));

  app.notFound((c) => c.json(new ApiError("NOT_FOUND", "No such endpoint").toBody(), 404));
  app.onError((error, c) => {
    const apiError = toApiError(error);
    if (apiError.code === "INTERNAL") {
      log.error("unhandled error", { path: c.req.path, method: c.req.method, error: String(error) });
    }
    return c.json(apiError.toBody(), apiError.status as ContentfulStatusCode, apiError.headers);
  });
  return app;
}

export type App = ReturnType<typeof createApp>;
