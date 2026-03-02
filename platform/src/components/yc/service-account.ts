import { ComponentResourceOptions, Input, Output } from "@pulumi/pulumi";
import * as yandex from "@pulumi/yandex";
import { Component, Transform, transform } from "../component";
import { Link } from "../link.js";

export interface ServiceAccountArgs {
  /**
   * Description of the service account.
   * @example
   * ```js
   * {
   *   description: "Service account for my app"
   * }
   * ```
   */
  description?: Input<string>;
  /**
   * [Transform](/docs/components/#transform) how this component creates its underlying
   * resources.
   */
  transform?: {
    /**
     * Transform the IAM Service Account resource.
     */
    serviceAccount?: Transform<yandex.IamServiceAccountArgs>;
  };
}

/**
 * The `ServiceAccount` component lets you create a [Yandex Cloud IAM Service Account](https://cloud.yandex.com/docs/iam/concepts/users/service-accounts).
 *
 * @example
 *
 * #### Minimal example
 *
 * ```ts title="sst.config.ts"
 * const sa = new sst.yc.ServiceAccount("MyServiceAccount");
 * ```
 *
 * #### With description
 *
 * ```ts title="sst.config.ts"
 * const sa = new sst.yc.ServiceAccount("MyServiceAccount", {
 *   description: "Service account for my app"
 * });
 * ```
 */
export class ServiceAccount extends Component implements Link.Linkable {
  private serviceAccount: yandex.IamServiceAccount;

  constructor(
    name: string,
    args?: ServiceAccountArgs,
    opts?: ComponentResourceOptions,
  ) {
    super(__pulumiType, name, args, opts);

    const parent = this;

    const serviceAccount = createServiceAccount();

    this.serviceAccount = serviceAccount;

    function createServiceAccount() {
      return new yandex.IamServiceAccount(
        ...transform(
          args?.transform?.serviceAccount,
          `${name}ServiceAccount`,
          {
            description: args?.description,
          },
          { parent },
        ),
      );
    }
  }

  /**
   * When you link a service account to a function, you can use it to authenticate
   * with Yandex Cloud services.
   *
   * @internal
   */
  getSSTLink() {
    return {
      properties: {
        id: this.serviceAccount.id,
        name: this.serviceAccount.name,
      },
    };
  }

  /**
   * The ID of the service account.
   */
  public get id(): Output<string> {
    return this.serviceAccount.id;
  }

  /**
   * The name of the service account.
   */
  public get name(): Output<string> {
    return this.serviceAccount.name;
  }

  /**
   * The underlying [resources](/docs/components/#nodes) this component creates.
   */
  public get nodes() {
    return {
      /**
       * The Yandex Cloud IAM Service Account.
       */
      serviceAccount: this.serviceAccount,
    };
  }
}

const __pulumiType = "sst:yc:ServiceAccount";
// @ts-expect-error
ServiceAccount.__pulumiType = __pulumiType;
