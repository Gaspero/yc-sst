import {
  ComponentResourceOptions,
  Input,
  Output,
  output,
} from "@pulumi/pulumi";
import * as yandex from "@pulumi/yandex";
import { Component, Transform, transform } from "../component";
import { Link } from "../link.js";
import type { ServiceAccount } from "./service-account.js";

export interface ServerlessContainerArgs {
  /**
   * URL of the container image to deploy.
   * @example
   * ```js
   * {
   *   image: "cr.yandex/my-registry/my-image:v1"
   * }
   * ```
   */
  image: Input<string>;
  /**
   * Memory in megabytes for the container. Must be aligned to 128MB.
   * @default `256`
   * @example
   * ```js
   * {
   *   memory: 512
   * }
   * ```
   */
  memory?: Input<number>;
  /**
   * Number of CPU cores for the container.
   * @default `1`
   * @example
   * ```js
   * {
   *   cores: 2
   * }
   * ```
   */
  cores?: Input<number>;
  /**
   * Core fraction (0-100) for the container.
   * @default `100`
   * @example
   * ```js
   * {
   *   coreFraction: 50
   * }
   * ```
   */
  coreFraction?: Input<number>;
  /**
   * Execution timeout in seconds (duration format) for the container.
   * @default `"15s"`
   * @example
   * ```js
   * {
   *   timeout: "60s"
   * }
   * ```
   */
  timeout?: Input<string>;
  /**
   * Environment variables for the container.
   * @example
   * ```js
   * {
   *   environment: {
   *     MY_VAR: "value"
   *   }
   * }
   * ```
   */
  environment?: Input<Record<string, Input<string>>>;
  /**
   * Service account to use for the container.
   * @example
   * ```js
   * {
   *   serviceAccount: myServiceAccount
   * }
   * ```
   */
  serviceAccount?: Input<ServiceAccount>;
  /**
   * [Transform](/docs/components/#transform) how this component creates its underlying
   * resources.
   */
  transform?: {
    /**
     * Transform the Serverless Container resource.
     */
    container?: Transform<yandex.ServerlessContainerArgs>;
  };
}

/**
 * The `ServerlessContainer` component lets you create a [Yandex Cloud Serverless Container](https://cloud.yandex.com/docs/serverless-containers/).
 *
 * @example
 *
 * #### Minimal example
 *
 * ```ts title="sst.config.ts"
 * const container = new sst.yc.ServerlessContainer("MyContainer", {
 *   image: "cr.yandex/my-registry/my-image:v1"
 * });
 * ```
 *
 * #### With environment variables
 *
 * ```ts title="sst.config.ts"
 * const container = new sst.yc.ServerlessContainer("MyContainer", {
 *   image: "cr.yandex/my-registry/my-image:v1",
 *   environment: {
 *     MY_VAR: "value"
 *   }
 * });
 * ```
 *
 * #### With service account
 *
 * ```ts title="sst.config.ts"
 * const sa = new sst.yc.ServiceAccount("MyServiceAccount");
 * const container = new sst.yc.ServerlessContainer("MyContainer", {
 *   image: "cr.yandex/my-registry/my-image:v1",
 *   serviceAccount: sa
 * });
 * ```
 */
export class ServerlessContainer extends Component implements Link.Linkable {
  private container: yandex.ServerlessContainer;

  constructor(
    name: string,
    args: ServerlessContainerArgs,
    opts?: ComponentResourceOptions,
  ) {
    super(__pulumiType, name, args, opts);

    const parent = this;

    const container = createContainer();

    this.container = container;

    function createContainer() {
      const serviceAccountId = args.serviceAccount
        ? output(args.serviceAccount).apply((sa) => sa.id)
        : undefined;

      return new yandex.ServerlessContainer(
        ...transform(
          args?.transform?.container,
          `${name}Container`,
          {
            memory: args.memory ?? 256,
            cores: args.cores ?? 1,
            coreFraction: args.coreFraction ?? 100,
            executionTimeout: args.timeout ?? "15s",
            serviceAccountId,
            image: {
              url: args.image,
              environment: args.environment,
            },
          },
          { parent },
        ),
      );
    }
  }

  /**
   * When you link a container to another resource, you can access the container's
   * properties.
   *
   * @internal
   */
  getSSTLink() {
    return {
      properties: {
        id: this.container.id,
        name: this.container.name,
        url: this.container.url,
      },
    };
  }

  /**
   * The ID of the container.
   */
  public get id(): Output<string> {
    return this.container.id;
  }

  /**
   * The name of the container.
   */
  public get name(): Output<string> {
    return this.container.name;
  }

  /**
   * The invoke URL of the container.
   */
  public get url(): Output<string> {
    return this.container.url;
  }

  /**
   * The underlying [resources](/docs/components/#nodes) this component creates.
   */
  public get nodes() {
    return {
      /**
       * The Yandex Cloud Serverless Container.
       */
      container: this.container,
    };
  }
}

const __pulumiType = "sst:yc:ServerlessContainer";
// @ts-expect-error
ServerlessContainer.__pulumiType = __pulumiType;
