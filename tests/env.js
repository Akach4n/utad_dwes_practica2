// Variables de entorno para los tests
import os from "node:os";
import path from "node:path";

process.env.JWT_SECRET = "test-secret-with-at-least-32-characters";
process.env.LOG_DIR = path.join(os.tmpdir(), "red-social-test-logs");
process.env.LOG_SILENT = "true";
process.env.SLACK_WEBHOOK_URL = "https://hooks.slack.test/webhook";
