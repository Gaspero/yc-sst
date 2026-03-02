import {
  ComponentResourceOptions,
  Input,
  Output,
  output,
  interpolate,
} from "@pulumi/pulumi";
import * as yandex from "@pulumi/yandex";
import { Component, Transform, transform } from "../component";
import { Link } from "../link.js";
import type { ServiceAccount } from "./service-account.js";
import type { ContainerRegistry } from "./container-registry.js";

export interface TanStackStartArgs {
  /**
   * Path to the directory where your TanStack Start app is located.
   * This path is relative to your `sst.config.ts`.
   * @default `"."`
   * @example
   * ```js
   * {
   *   path: "packages/web"
   * }
   * ```
   */
  path?: Input<string>;
  /**
   * The container image URL to deploy.
   * This should be the full image URL including the registry.
   * @example
   * ```js
   * {
   *   image: "cr.yandex/my-registry/my-app:v1"
   * }
   * ```
   */
  image: Input<string>;
  /**
   * Memory in megabytes for the container. Must be aligned to 128MB.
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
   * Execution timeout in seconds (duration format) for the container.
   * @default `"60s"`
   * @example
   * ```js
   * {
   *   timeout: "120s"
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
 * The `TanStackStart` component lets you deploy a [TanStack Start](https://tanstack.com/start/latest) app to Yandex Cloud.
 *
 * :::note
 * This component deploys your TanStack Start app as a containerized serverless application.
 * You need to build and push your Docker image to Yandex Container Registry first.
 * :::
 *
 * @example
 *
 * #### Minimal example
 *
 * ```ts title="sst.config.ts"
 * const app = new sst.yc.TanStackStart("MyApp", {
 *   image: "cr.yandex/my-registry/my-app:v1"
 * });
 * ```
 *
 * #### With environment variables
 *
 * ```ts title="sst.config.ts"
 * const app = new sst.yc.TanStackStart("MyApp", {
 *   image: "cr.yandex/my-registry/my-app:v1",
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
 *   image: "cr.yandex/my-registry/my-app:v1",
 *   serviceAccount: sa
 * });
 * ```
 *
 * #### With custom resources
 *
 * ```ts title="sst.config.ts"
 * const app = new sst.yc.TanStackStart("MyApp", {
 *   image: "cr.yandex/my-registry/my-app:v1",
 *   memory: 1024,
 *   cores: 2,
 *   timeout: "120s"
 * });
 * ```
 */
export class TanStackStart extends Component implements Link.Linkable {
  private container: yandex.ServerlessContainer;

  constructor(
    name: string,
    args: TanStackStartArgs,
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
            memory: args.memory ?? 512,
            cores: args.cores ?? 1,
            coreFraction: 100,
            executionTimeout: args.timeout ?? "60s",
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
   * When you link the app to another resource, you can access the app's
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
   * The URL of the container.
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

const __pulumiType = "sst:yc:TanStackStart";
// @ts-expect-error
TanStackStart.__pulumiType = __pulumiType;
