import { logger } from "./logger.js";

// Envía un mensaje al canal de Slack; nunca lanza errores
export const notifySlack = async (text) => {
  const url = process.env.SLACK_WEBHOOK_URL;
  if (!url) {
    logger.warn("SLACK", "SLACK_WEBHOOK_URL is not configured");
    return;
  }
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) logger.warn("SLACK", `Slack responded with ${response.status}`);
  } catch (err) {
    logger.warn("SLACK", `Could not send message: ${err.message}`);
  }
};
