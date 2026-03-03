/// <reference path="./.sst/platform/config.d.ts" />

export default $config({
  app(input) {
    return {
      name: "yc-tanstack-start",
      removal: input?.stage === "production" ? "retain" : "remove",
      home: "aws", // Use AWS for state storage
      providers: {
        yandex: {
          cloudId: process.env.YC_CLOUD_ID,
          folderId: process.env.YC_FOLDER_ID,
          token: process.env.YC_TOKEN
        }
      }
    };
  },
  async run() {
    // Create service account
    const sa = new sst.yc.ServiceAccount("MyServiceAccount", {
      description: "Service account for TanStack Start app"
    });

    // Deploy the TanStack Start app using serverless functions
    const app = new sst.yc.TanStackStart("MyApp", {
      memory: 512,
      timeout: "60",
      serviceAccount: sa,
      environment: {
        NODE_ENV: "production"
      }
    });

    return {
      url: app.url
    };
  },
});
