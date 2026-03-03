import fs from "fs";
import path from "path";
import { globSync } from "glob";
import crypto from "crypto";
import { ComponentResourceOptions, Output } from "@pulumi/pulumi";
import * as yandex from "@pulumi/yandex";
import { Component } from "../component";
import { Link } from "../link.js";
import { VisibleError } from "../error.js";
import { Function, FunctionArgs } from "./function.js";
import { StorageBucket, StorageBucketArgs } from "./storage-bucket.js";
import { BaseSsrSiteArgs, buildApp } from "../base/base-ssr-site.js";
import { Prettify } from "../component.js";
import { LogicalName } from "../naming.js";
import { LogicalIdentifier } from "../logical-id.js";

export interface SsrSiteArgs extends BaseSsrSiteArgs {
  /**
   * Path to the directory where your SSR site is located.
   * This path is relative to your `sst.config.ts`.
   * @default `"."`
   * @example
   * ```js
   * {
   *   path: "packages/web"
   * }
   * ```
   */
  path?: string;
  
  /**
   * Permissions for the server function.
   * @example
   * ```js
   * {
   *   permissions: [
   *     {
   *       actions: ["storage:GetObject", "storage:PutObject"],
   *       resources: ["arn:yc:storage:region:folder-id:bucket/my-bucket/*"]
   *     }
   *   ]
   * }
   * ```
   */
  permissions?: FunctionArgs["permissions"];
  
  /**
   * Environment variables for the function.
   * @example
   * ```js
   * {
   *   environment: {
   *     NODE_ENV: "production",
   *     MY_VAR: "value"
   *   }
   * }
   * ```
   */
  environment?: Record<string, string>;
  
  /**
   * Memory allocated to the server function in megabytes.
   * Must be aligned to 128MB.
   * @default `512`
   * @example
   * ```js
   * {
   *   memory: 1024
   * }
   * ```
   */
  memory?: number;
  
  /**
   * Execution timeout for the server function in seconds.
   * @default `"60"`
   * @example
   * ```js
   * {
   *   timeout: "120"
   * }
   * ```
   */
  timeout?: string;
  
  /**
   * Service account to use for the function.
   * @example
   * ```js
   * {
   *   serviceAccount: myServiceAccount
   * }
   * ```
   */
  serviceAccount?: any;
}

export interface Plan {
  server?: {
    handler: string;
    bundle: string;
    memory?: number;
    timeout?: string;
  };
  assets: {
    from: string;
    to: string;
    cached: boolean;
  }[];
  base?: string;
  custom404?: string;
}

export class SsrSite extends Component {
  private fn: Function;
  private bucket: StorageBucket;

  constructor(
    name: string,
    args: SsrSiteArgs = {},
    opts?: ComponentResourceOptions
  ) {
    super(__pulumiType, name, args, opts);

    const parent = this;

    const outputPath = buildApp(name, args, args.path);
    const buildPlan = this.buildPlan(outputPath);

    const assets = buildPlan.apply((plan) => {
      const assets = [];
      for (const asset of plan.assets || []) {
        assets.push({
          from: path.join($cli.paths.root, asset.from),
          to: asset.to,
          cached: asset.cached,
        });
      }
      return assets;
    });

    // Create storage bucket for static assets
    this.bucket = new StorageBucket(`${name}Assets`, {
      transform: {
        bucket: {
          acl: "public-read",
          website: {
            indexDocument: "index.html",
            errorDocument: plan.custom404 || "404.html",
          },
        },
      },
    });

    // Upload static assets
    assets.apply((assets) => {
      for (const asset of assets) {
        const files = globSync(asset.from, { nodir: true });
        for (const file of files) {
          const relativePath = path.relative(asset.from, file);
          const key = path.join(asset.to, relativePath);
          
          // Calculate hash for versioning
          const hash = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
          const versionedKey = `${key}?v=${hash}`;
          
          new yandex.StorageBucketObject(`${name}${key.replace(/\W/g, '')}`, {
            bucket: this.bucket.name,
            key: versionedKey,
            source: new pulumi.asset.FileAsset(file),
            contentType: getContentType(relativePath),
          }, { parent });
        }
      }
    });

    // Create server function
    const serverConfig = buildPlan.apply((plan) => {
      return plan.server || {
        handler: "index.handler",
        bundle: path.join($cli.paths.root, ".output", "server"),
        memory: args.memory ?? 512,
        timeout: args.timeout ?? "60",
      };
    });

    this.fn = new Function(`${name}Server`, {
      handler: serverConfig.apply(config => config.handler),
      memory: serverConfig.apply(config => config.memory),
      timeout: serverConfig.apply(config => config.timeout),
      environment: args.environment,
      serviceAccount: args.serviceAccount,
      runtime: "nodejs18",
    });

    // Link function to bucket for read permissions
    this.fn.addBucketReadPermission(this.bucket);
  }

  protected buildPlan(outputPath: Output<string>): Output<Plan> {
    return outputPath.apply((outputPath) => {
      // Check if this is a Nitro project with aws-lambda preset
      const nitroPath = path.join(outputPath, ".output", "nitro.json");
      if (!fs.existsSync(nitroPath)) {
        throw new VisibleError(
          "No Nitro configuration found. Make sure you're using a Nitro-based SSR framework."
        );
      }

      const nitro = JSON.parse(fs.readFileSync(nitroPath, "utf-8"));

      if (nitro.preset !== "aws-lambda") {
        throw new VisibleError(
          `Unsupported Nitro preset: "${nitro.preset}". aws-lambda preset is required for Yandex Cloud Serverless Functions.`
        );
      }

      const serverOutputPath = path.join(outputPath, ".output", "server");

      // Extract base path if configured
      let basepath;
      try {
        const serverNitroChunk = fs.readFileSync(
          path.join(serverOutputPath, "chunks", "_", "server.mjs"),
          "utf-8"
        );
        basepath = serverNitroChunk.match(/ROUTER_BASEPATH = "(.*)"/)?.[1];
      } catch (e) {
        // No base path configured
      }

      // Remove conflicting directories from static assets
      fs.rmSync(path.join(outputPath, ".output", "public", "_server"), {
        recursive: true,
        force: true,
      });

      return {
        base: basepath,
        server: {
          handler: "index.handler",
          bundle: serverOutputPath,
          memory: 512,
          timeout: "60",
        },
        assets: [
          {
            from: path.join(".output", "public"),
            to: "",
            cached: true,
          },
        ],
      };
    });
  }

  public get url(): Output<string> {
    // For now, return the storage bucket URL
    // Future: Could use API Gateway for unified URL
    return this.bucket.url;
  }

  public get nodes() {
    return {
      function: this.fn,
      bucket: this.bucket,
    };
  }
}

function getContentType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  const types: { [key: string]: string } = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "application/javascript",
    ".json": "application/json",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".txt": "text/plain",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
  };
  return types[ext] || "application/octet-stream";
}

const __pulumiType = "sst:yc:SsrSite";
// @ts-expect-error
SsrSite.__pulumiType = __pulumiType;