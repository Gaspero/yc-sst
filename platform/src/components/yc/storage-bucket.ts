import { ComponentResourceOptions, Input, Output } from "@pulumi/pulumi";
import * as yandex from "@pulumi/yandex";
import { Component, Transform, transform } from "../component";
import { Link } from "../link.js";

export interface StorageBucketArgs {
  /**
   * The [predefined ACL](https://cloud.yandex.com/docs/storage/concepts/acl#predefined_acls) to apply.
   * @default `"private"`
   * @example
   * ```js
   * {
   *   acl: "public-read"
   * }
   * ```
   */
  acl?: Input<string>;
  /**
   * [Transform](/docs/components/#transform) how this component creates its underlying
   * resources.
   */
  transform?: {
    /**
     * Transform the Storage Bucket resource.
     */
    bucket?: Transform<yandex.StorageBucketArgs>;
  };
}

/**
 * The `StorageBucket` component lets you add a [Yandex Cloud Storage Bucket](https://cloud.yandex.com/docs/storage/concepts/bucket)
 * to your app.
 *
 * @example
 *
 * #### Minimal example
 *
 * ```ts title="sst.config.ts"
 * const bucket = new sst.yc.StorageBucket("MyBucket");
 * ```
 *
 * #### Configure CORS
 *
 * ```ts title="sst.config.ts"
 * const bucket = new sst.yc.StorageBucket("MyBucket", {
 *   transform: {
 *     bucket: {
 *       corsRules: [{
 *         allowedHeaders: ["*"],
 *         allowedMethods: ["GET", "PUT"],
 *         allowedOrigins: ["https://example.com"],
 *         exposeHeaders: ["ETag"],
 *         maxAgeSeconds: 3000,
 *       }]
 *     }
 *   }
 * });
 * ```
 *
 * #### Enable static website hosting
 *
 * ```ts title="sst.config.ts"
 * const bucket = new sst.yc.StorageBucket("MyBucket", {
 *   transform: {
 *     bucket: {
 *       acl: "public-read",
 *       website: {
 *         indexDocument: "index.html",
 *         errorDocument: "error.html"
 *       }
 *     }
 *   }
 * });
 * ```
 */
export class StorageBucket extends Component implements Link.Linkable {
  private bucket: yandex.StorageBucket;

  constructor(
    name: string,
    args?: StorageBucketArgs,
    opts?: ComponentResourceOptions,
  ) {
    super(__pulumiType, name, args, opts);

    const parent = this;

    const bucket = createBucket();

    this.bucket = bucket;

    function createBucket() {
      return new yandex.StorageBucket(
        ...transform(
          args?.transform?.bucket,
          `${name}Bucket`,
          {
            acl: args?.acl ?? "private",
          },
          { parent },
        ),
      );
    }
  }

  /**
   * When you link a bucket to a function, you can interact with it using the
   * Yandex Cloud SDK.
   *
   * @internal
   */
  getSSTLink() {
    return {
      properties: {
        name: this.bucket.bucket,
        bucketDomainName: this.bucket.bucketDomainName,
      },
    };
  }

  /**
   * The name of the Storage Bucket.
   */
  public get name(): Output<string> {
    return this.bucket.bucket;
  }

  /**
   * The bucket domain name.
   */
  public get domainName(): Output<string> {
    return this.bucket.bucketDomainName;
  }

  /**
   * The website endpoint, if the bucket is configured with a website.
   */
  public get websiteEndpoint(): Output<string> {
    return this.bucket.websiteEndpoint;
  }

  /**
   * The underlying [resources](/docs/components/#nodes) this component creates.
   */
  public get nodes() {
    return {
      /**
       * The Yandex Cloud Storage Bucket.
       */
      bucket: this.bucket,
    };
  }
}

const __pulumiType = "sst:yc:StorageBucket";
// @ts-expect-error
StorageBucket.__pulumiType = __pulumiType;
