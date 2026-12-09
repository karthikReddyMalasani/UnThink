import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import thinkHandler from "./api/think.js";

function localThinkApi() {
  return {
    name: "unthink-local-api",
    configureServer(server) {
      server.middlewares.use("/api/think", async (req, res) => {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);

        try {
          const body = Buffer.concat(chunks).toString("utf8");
          req.body = body ? JSON.parse(body) : {};
        } catch {
          res.statusCode = 400;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "Request body must be valid JSON." }));
          return;
        }

        const response = {
          status(code) {
            res.statusCode = code;
            return this;
          },
          json(payload) {
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.end(JSON.stringify(payload));
          }
        };

        await thinkHandler(req, response);
      });
    }
  };
}

export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ""));
  return { plugins: [react(), localThinkApi()] };
});
