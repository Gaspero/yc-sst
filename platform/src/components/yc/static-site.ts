import { ComponentResourceOptions, Input, Output } from "@pulumi/pulumi";
import * as yandex from "@pulumi/yandex";
import { Component, Transform, transform } from "../component";
import { Link } from "../link.js";

export interface StaticSiteArgs {
  /**
   * The index document for the website.
   * @default `"index.html"`
   * @example
   * ```js
   * {
   *   indexDocument: "index.html"
   * }
   * ```
   */
  indexDocument?: Input<string>;
  /**
   * The error document for the website.
   * @example
   * ```js
   * {
   *   errorDocument: "404.html"
   * }
   * ```
   */
  errorDocument?: Input<string>;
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
 * The `StaticSite` component lets you deploy a static website to Yandex Cloud Storage.
 *
 * @example
 *
 * #### Minimal example
 *
 * ```ts title="sst.config.ts"
 * const site = new sst.yc.StaticSite("MySite");
 * ```
 *
 * #### With error document
 *
 * ```ts title="sst.config.ts"
 * const site = new sst.yc.StaticSite("MySite", {
 *   errorDocument: "404.html"
 * });
 * ```
 */
export class StaticSite extends Component implements Link.Linkable {
  private bucket: yandex.StorageBucket;

  constructor(
    name: string,
    args?: StaticSiteArgs,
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
            acl: "public-read",
            website: {
              indexDocument: args?.indexDocument ?? "index.html",
              errorDocument: args?.errorDocument,
            },
          },
          { parent },
        ),
      );
    }
  }

  /**
   * When you link the site to another resource, you can access the site's
   * properties.
   *
   * @internal
   */
  getSSTLink() {
    return {
      properties: {
        name: this.bucket.bucket,
        bucketDomainName: this.bucket.bucketDomainName,
        websiteEndpoint: this.bucket.websiteEndpoint,
      },
    };
  }

  /**
   * The name of the bucket.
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
   * The website endpoint.
   */
  public get url(): Output<string> {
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

const __pulumiType = "sst:yc:StaticSite";
// @ts-expect-error
StaticSite.__pulumiType = __pulumiType;
