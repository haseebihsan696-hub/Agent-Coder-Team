import { Router } from "express";
import { createProxyMiddleware } from "http-proxy-middleware";

const router = Router();

const agentProxy = createProxyMiddleware({
  target: "http://localhost:8001",
  changeOrigin: true,
  pathRewrite: {
    "^/api/agent": "",
  },
  on: {
    error: (err, req, res) => {
      const response = res as any;
      response.status(503).json({ error: "Agent service unavailable. It may still be starting up." });
    },
  },
});

router.use("/agent", agentProxy);

export default router;
