import { Router } from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import type { ClientRequest } from "http";
import type { Request } from "express";

const router = Router();

const agentProxy = createProxyMiddleware({
  target: "http://localhost:8001",
  changeOrigin: true,
  pathRewrite: {
    "^/api/agent": "",
  },
  on: {
    proxyReq: (proxyReq: ClientRequest, req: Request) => {
      // Express body-parser already consumed the body stream — rewrite it onto the proxy request.
      if (req.body && Object.keys(req.body).length > 0) {
        const bodyData = JSON.stringify(req.body);
        proxyReq.setHeader("Content-Type", "application/json");
        proxyReq.setHeader("Content-Length", Buffer.byteLength(bodyData));
        proxyReq.write(bodyData);
        proxyReq.end();
      }
    },
    error: (_err: Error, _req: Request, res: any) => {
      res.status(503).json({ error: "Agent service unavailable. Make sure the Python agent is running." });
    },
  },
});

router.use("/agent", agentProxy);

export default router;
