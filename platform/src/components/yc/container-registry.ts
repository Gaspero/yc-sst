import {
  ComponentResourceOptions,
  Input,
  Output,
} from "@pulumi/pulumi";
import * as yandex from "@pulumi/yandex";
import { Component, Transform, transform } from "../component";
import { Link } from "../link.js";

export interface ContainerRegistryArgs {
  /**
   * Labels to assign to the registry.
   * @example
   * ```js
   * {
   *   labels: {
   *     environment: "production"
   *   }
   * }
   * ```
   */
  labels?: Input<Record<string, Input<string>>>;
  /**
   * [Transform](/docs/components/#transform) how this component creates its underlying
   * resources.
   */
  transform?: {
    /**
     * Transform the Container Registry resource.
     */
    registry?: Transform<yandex.ContainerRegistryArgs>;
  };
}

/**
 * The `ContainerRegistry` component lets you create a [Yandex Cloud Container Registry](https://cloud.yandex.com/docs/container-registry/concepts/registry).
 *
 * @example
 *
 * #### Minimal example
 *
 * ```ts title="sst.config.ts"
 * const registry = new sst.yc.ContainerRegistry("MyRegistry");
 * ```
 *
 * #### With labels
 *
 * ```ts title="sst.config.ts"
 * const registry = new sst.yc.ContainerRegistry("MyRegistry", {
 *   labels: {
 *     environment: "production"
 *   }
 * });
 * ```
 */
export class ContainerRegistry extends Component implements Link.Linkable {
  private registry: yandex.ContainerRegistry;

  constructor(
    name: string,
    args?: ContainerRegistryArgs,
    opts?: ComponentResourceOptions,
  ) {
    super(__pulumiType, name, args, opts);

    const parent = this;

    const registry = createRegistry();

    this.registry = registry;

    function createRegistry() {
      return new yandex.ContainerRegistry(
        ...transform(
          args?.transform?.registry,
          `${name}Registry`,
          {
            labels: args?.labels,
          },
          { parent },
        ),
      );
    }
  }

  /**
   * When you link a registry to another resource, you can access the registry's
   * properties.
   *
   * @internal
   */
  getSSTLink() {
    return {
      properties: {
        id: this.registry.id,
        name: this.registry.name,
      },
    };
  }

  /**
   * The ID of the registry.
   */
  public get id(): Output<string> {
    return this.registry.id;
  }

  /**
   * The name of the registry.
   */
  public get name(): Output<string> {
    return this.registry.name;
  }

  /**
   * The status of the registry.
   */
  public get status(): Output<string> {
    return this.registry.status;
  }

  /**
   * The underlying [resources](/docs/components/#nodes) this component creates.
   */
  public get nodes() {
    return {
      /**
       * The Yandex Cloud Container Registry.
       */
      registry: this.registry,
    };
  }
}

const __pulumiType = "sst:yc:ContainerRegistry";
// @ts-expect-error
ContainerRegistry.__pulumiType = __pulumiType;
