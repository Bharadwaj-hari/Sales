module.exports = {
    apps: [
      {
        name: "Tracer-Back-End",
        script: "dist/main.js", // or your entry point if different
        instances: 1,
        autorestart: true,
        watch: false,
        max_memory_restart: "10000M",
      },
    ],
  };
  