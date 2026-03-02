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

export interface FunctionArgs {
  /**
   * Path to the handler file for the function.
   * @example
   * ```js
   * {
   *   handler: "src/index.handler"
   * }
   * ```
   */
  handler: Input<string>;
  /**
   * Runtime for the function.
   * @default `"nodejs18"`
   * @example
   * ```js
   * {
   *   runtime: "python311"
   * }
   * ```
   */
  runtime?: Input<string>;
  /**
   * Memory in megabytes for the function. Must be aligned to 128MB.
   * @default `128`
   * @example
   * ```js
   * {
   *   memory: 256
   * }
   * ```
   */
  memory?: Input<number>;
  /**
   * Execution timeout in seconds for the function.
   * @default `"10"`
   * @example
   * ```js
   * {
   *   timeout: "30"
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
   *     MY_VAR: "value"
   *   }
   * }
   * ```
   */
  environment?: Input<Record<string, Input<string>>>;
  /**
   * Service account to use for the function.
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
     * Transform the Function resource.
     */
    function?: Transform<yandex.FunctionArgs>;
  };
}

/**
 * The `Function` component lets you create a [Yandex Cloud Serverless Function](https://cloud.yandex.com/docs/functions/).
 *
 * @example
 *
 * #### Minimal example
 *
 * ```ts title="sst.config.ts"
 * const func = new sst.yc.Function("MyFunction", {
 *   handler: "src/index.handler"
 * });
 * ```
 *
 * #### With environment variables
 *
 * ```ts title="sst.config.ts"
 * const func = new sst.yc.Function("MyFunction", {
 *   handler: "src/index.handler",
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
 * const func = new sst.yc.Function("MyFunction", {
 *   handler: "src/index.handler",
 *   serviceAccount: sa
 * });
 * ```
 */
export class Function extends Component implements Link.Linkable {
  private fn: yandex.Function;

  constructor(
    name: string,
    args: FunctionArgs,
    opts?: ComponentResourceOptions,
  ) {
    super(__pulumiType, name, args, opts);

    const parent = this;

    const fn = createFunction();

    this.fn = fn;

    function createFunction() {
      const serviceAccountId = args.serviceAccount
        ? output(args.serviceAccount).apply((sa) => sa.id)
        : undefined;

      return new yandex.Function(
        ...transform(
          args?.transform?.function,
          `${name}Function`,
          {
            runtime: args.runtime ?? "nodejs18",
            entrypoint: args.handler,
            memory: args.memory ?? 128,
            executionTimeout: args.timeout ?? "10",
            environment: args.environment,
            serviceAccountId,
            userHash: Date.now().toString(),
          },
          { parent },
        ),
      );
    }
  }

  /**
   * When you link a function to another resource, you can access the function's
   * properties.
   *
   * @internal
   */
  getSSTLink() {
    return {
      properties: {
        id: this.fn.id,
        name: this.fn.name,
      },
    };
  }

  /**
   * The ID of the function.
   */
  public get id(): Output<string> {
    return this.fn.id;
  }

  /**
   * The name of the function.
   */
  public get name(): Output<string> {
    return this.fn.name;
  }

  /**
   * The version of the function.
   */
  public get version(): Output<string> {
    return this.fn.version;
  }

  /**
   * The underlying [resources](/docs/components/#nodes) this component creates.
   */
  public get nodes() {
    return {
      /**
       * The Yandex Cloud Function.
       */
      function: this.fn,
    };
  }
}

const __pulumiType = "sst:yc:Function";
// @ts-expect-error
Function.__pulumiType = __pulumiType;
