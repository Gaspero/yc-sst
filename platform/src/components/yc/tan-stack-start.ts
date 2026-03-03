import fs from "fs";
import path from "path";
import { globSync } from "glob";
import crypto from "crypto";
import archiver from "archiver";
import { glob } from "glob";
import { ComponentResourceOptions, Output, Input, output, asset as pulumiAsset } from "@pulumi/pulumi";
import * as yandex from "@pulumi/yandex";
import { Component, Transform, transform } from "../component";
import { Link } from "../link.js";
import { VisibleError } from "../error.js";
import { BaseSsrSiteArgs, buildApp } from "../base/base-ssr-site.js";

export interface TanStackStartArgs extends BaseSsrSiteArgs {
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
  memory?: Input<number>;
  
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
  timeout?: Input<string>;
  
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
    streaming?: boolean;
  };
  assets: {
    from: string;
    to: string;
    cached: boolean;
  }[];
  base?: string;
  custom404?: string;
}

/**
 * The `TanStackStart` component lets you deploy a [TanStack Start](https://tanstack.com/start/latest) app to Yandex Cloud.
 *
 * :::note
 * This component deploys your TanStack Start app as a serverless function application.
 * It automatically builds your app and uploads it to Yandex Cloud Functions.
 * :::
 *
 * @example
 *
 * #### Minimal example
 *
 * ```ts title="sst.config.ts"
 * const app = new sst.yc.TanStackStart("MyApp");
 * ```
 *
 * #### With environment variables
 *
 * ```ts title="sst.config.ts"
 * const app = new sst.yc.TanStackStart("MyApp", {
 *   environment: {
 *     DATABASE_URL: "postgresql://..."
 *   }
 * });
 * ```
 *
 * #### With service account
 *
 * ```ts title="sst.config.ts"
 * const sa = new sst.yc.ServiceAccount("MyServiceAccount");
 * const app = new sst.yc.TanStackStart("MyApp", {
 *   serviceAccount: sa
 * });
 * ```
 *
 * #### With custom resources
 *
 * ```ts title="sst.config.ts"
 * const app = new sst.yc.TanStackStart("MyApp", {
 *   memory: 1024,
 *   timeout: "120"
 * });
 * ```
 */
export class TanStackStart extends Component {
  private fn!: yandex.Function;
  private bucket!: yandex.StorageBucket;

  constructor(
    name: string,
    args: TanStackStartArgs = {},
    opts?: ComponentResourceOptions
  ) {
    super(__pulumiType, name, args, opts);

    const parent = this;

    const outputPath = buildApp(
      parent,
      name,
      args,
      output(args.path ?? "."),
    );
    const buildPlan = this.buildPlan(outputPath);

    // Create storage bucket for static assets
    this.bucket = new yandex.StorageBucket(
      ...transform(
        undefined,
        `${name}Assets`,
        {
          acl: "public-read",
          website: {
            indexDocument: "index.html",
            errorDocument: "404.html",
          },
        },
        { parent }
      )
    );

    // Upload static assets and create function
    const deploy = buildPlan.apply((plan) => {
      // Upload static assets
      const bucketFiles: any[] = [];
      
      if (plan.assets && plan.assets.length > 0) {
        for (const asset of plan.assets) {
          const files = globSync(asset.from, { 
            cwd: $cli.paths.root,
            nodir: true,
            dot: true
          });
          
          for (const file of files) {
            const source = path.join($cli.paths.root, asset.from, file);
            const content = fs.readFileSync(source, 'utf-8');
            const hash = crypto.createHash('sha256').update(content).digest('hex');
            
            bucketFiles.push({
              source,
              key: path.join(asset.to, file),
              hash,
              contentType: getContentType(file),
            });
          }
        }
      }

      // Upload each file
      for (const file of bucketFiles) {
        const key = `${file.key}?v=${file.hash}`;
        new yandex.StorageObject(
          `${name}${file.key.replace(/\W/g, '')}`,
          {
            bucket: this.bucket.bucket,
            key,
            source: file.source,
            contentType: file.contentType,
          },
          { parent }
        );
      }

      // Create server function with zip bundling
      const serverConfig = plan.server || {
        handler: "index.handler",
        bundle: path.join($cli.paths.root, ".output", "server"),
        memory: args.memory ?? 512,
        timeout: args.timeout ?? "60",
      };

      // Create zip file from server bundle
      const zipPath = path.resolve(
        $cli.paths.work,
        "artifacts",
        name,
        "server-code.zip",
      );

      // Function to create the zip file
      const createZip = () => {
        return new Promise<string>((resolve, reject) => {
          fs.promises.mkdir(path.dirname(zipPath), {
            recursive: true,
          }).then(() => {
            const ws = fs.createWriteStream(zipPath);
            const archive = archiver("zip", {
              // Ensure deterministic zip file hashes
              statConcurrency: 1,
            });
            archive.on("warning", reject);
            archive.on("error", reject);
            ws.once("close", () => {
              resolve(zipPath);
            });
            archive.pipe(ws);

            // Add all files from the server bundle directory
            const files = globSync("**", {
              cwd: serverConfig.bundle,
              dot: true,
            });

            files.sort((a: string, b: string) => a.localeCompare(b));
            for (const file of files) {
              const filePath = path.join(serverConfig.bundle, file);
              archive.file(filePath, {
                name: file,
                date: new Date(0),
              });
            }

            archive.finalize();
          }).catch(reject);
        });
      };

      // Create the function with zip content
      this.fn = new yandex.Function(`${name}Server`, {
        entrypoint: serverConfig.handler,
        memory: serverConfig.memory ?? 512,
        executionTimeout: serverConfig.timeout,
        environment: args.environment,
        serviceAccountId: args.serviceAccount?.id,
        runtime: "nodejs22",
        userHash: Date.now().toString(),
        content: {
          zipFilename: zipPath,
        },
      });

      // Trigger zip creation (this will happen during deployment)
      createZip();

      // Give function read access to bucket
      new yandex.FunctionIamBinding(`${name}BucketRead`, {
        functionId: this.fn.id,
        members: ["system:allUsers"],
        role: "storage.viewer",
      }, { parent });

      return { bucketFiles };
    });

    this.registerOutputs({
      url: this.bucket.websiteEndpoint,
    });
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
      const publicDir = path.join(outputPath, ".output", "public");
      if (fs.existsSync(path.join(publicDir, "_server"))) {
        fs.rmSync(path.join(publicDir, "_server"), {
          recursive: true,
          force: true,
        });
      }

      return {
        base: basepath,
        server: {
          handler: "index.handler",
          bundle: serverOutputPath,
          memory: 512,
          timeout: "60",
          streaming: nitro?.config?.awsLambda?.streaming === true,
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
    return this.bucket.websiteEndpoint;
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

const __pulumiType = "sst:yc:TanStackStart";
// @ts-expect-error
TanStackStart.__pulumiType = __pulumiType;