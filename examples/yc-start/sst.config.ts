/// <reference path="./.sst/platform/config.d.ts" />

/**
 * This example demonstrates deploying a TanStack Start app to Yandex Cloud.
 * 
 * Before running this example, you need to:
 * 1. Set up Yandex Cloud credentials (YC_TOKEN, YC_CLOUD_ID, YC_FOLDER_ID)
 * 2. Build and push your Docker image to Yandex Container Registry
 * 
 * Example sst.config.ts for Yandex Cloud:
 * 
 * ```ts
 * export default $config({
 *   app(input) {
 *     return {
 *       name: "yc-tanstack-start",
 *       home: "aws", // Use AWS for state storage
 *       providers: {
 *         yandex: {
 *           cloudId: process.env.YC_CLOUD_ID,
 *           folderId: process.env.YC_FOLDER_ID,
 *           token: process.env.YC_TOKEN
 *         }
 *       }
 *     };
 *   },
 *   async run() {
 *     // Create a service account
 *     const sa = new sst.yc.ServiceAccount("MyServiceAccount", {
 *       description: "Service account for TanStack Start app"
 *     });
 * 
 *     // Deploy the TanStack Start app as a serverless container
 *     const app = new sst.yc.TanStackStart("MyApp", {
 *       image: "cr.yandex/my-registry/my-app:v1",
 *       memory: 512,
 *       cores: 1,
 *       serviceAccount: sa,
 *       environment: {
 *         NODE_ENV: "production"
 *       }
 *     });
 * 
 *     return {
 *       url: app.url
 *     };
 *   }
 * });
 * ```
 */

export default $config({
  app(input) {
    return {
      name: "yc-tanstack-start",
      home: "aws",
      providers: {
        yandex: {
          cloudId: process.env.YC_CLOUD_ID!,
          folderId: process.env.YC_FOLDER_ID!,
          token: process.env.YC_TOKEN!
        }
      }
    };
  },
  async run() {
    // Example: Create a storage bucket
    const bucket = new sst.yc.StorageBucket("MyBucket", {
      transform: {
        bucket: {
          acl: "private"
        }
      }
    });

    // Example: Create a service account
    const sa = new sst.yc.ServiceAccount("MyServiceAccount", {
      description: "Service account for my app"
    });

    // Example: Create a static website
    const site = new sst.yc.StaticSite("MySite", {
      errorDocument: "404.html"
    });

    return {
      bucketName: bucket.name,
      serviceAccountId: sa.id,
      siteUrl: site.url
    };
  }
});
