import { TEST_ORIGIN, TEST_STORAGE_DIR, testDatabaseUrl } from "./test-env";

process.env.DATABASE_URL = testDatabaseUrl();
process.env.NODE_ENV = "test";
process.env.LOG_LEVEL = "silent";
process.env.SESSION_SECRET ??= "test-secret-test-secret-test-secret-0123456789";
process.env.ALLOWED_ORIGINS = TEST_ORIGIN;
process.env.STORAGE_DRIVER = "local";
process.env.STORAGE_DIR = TEST_STORAGE_DIR;
process.env.MEDIA_PUBLIC_BASE = "/api/v1/media/file";
process.env.WEB_REVALIDATE_URL = "";
process.env.TRUSTED_PROXY_HOPS = "1";
process.env.FORM_RATE_LIMIT = "10";
