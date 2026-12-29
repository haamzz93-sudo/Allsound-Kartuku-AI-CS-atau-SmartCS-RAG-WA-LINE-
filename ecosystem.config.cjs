module.exports = {
  apps: [
    {
      name: "smartcs-web",
      cwd: "./frontend-nextjs",
      script: "npm",
      args: "run start",
      restart_delay: 3000,
      autorestart: true,
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
    },
    {
      name: "smartcs-wa-bridge",
      cwd: "./wa-bridge",
      script: "index.js",
      restart_delay: 5000,
      autorestart: true,
      env: {
        SMARTCS_INBOUND_URL: "http://localhost:3000/api/rag/inbound",
        TENANT_ID: "1",
        INSTANCE_NAME: "allsound-main",
      },
    },
  ],
};
