/**
 * @packageDocumentation
 * 
 * Yandex Cloud components for SST.
 * 
 * These components allow you to deploy resources to Yandex Cloud using SST.
 * 
 * :::note
 * This provider uses the archived @pulumi/yandex v0.13.0 package. Some features
 * may not be available or may not work with the latest Yandex Cloud API.
 * :::
 * 
 * ## Example
 * 
 * ```ts title="sst.config.ts"
 * /// <reference path="./.sst/platform/config.d.ts" />
 * 
 * export default $config({
 *   app(input) {
 *     return {
 *       name: "my-yc-app",
 *       home: "aws",
 *       providers: {
 *         yandex: {
 *           cloudId: "b1g...",
 *           folderId: "b1g...",
 *           token: process.env.YC_TOKEN
 *         }
 *       }
 *     };
 *   },
 *   async run() {
 *     const bucket = new sst.yc.StorageBucket("MyBucket");
 *     return { bucket: bucket.name };
 *   }
 * });
 * ```
 */

// Components will be exported here as they are implemented
export * from "./storage-bucket.js";
export * from "./service-account.js";
export * from "./function.js";
export * from "./container-registry.js";
export * from "./serverless-container.js";
export * from "./vpc.js";
export * from "./dns.js";
export * from "./tan-stack-start.js";
export * from "./static-site.js";
// export * from "./function.js";
// export * from "./container-registry.js";
// export * from "./serverless-container.js";
// export * from "./vpc.js";
// export * from "./dns.js";
// export * from "./tan-stack-start.js";
// export * from "./static-site.js";

export {};
