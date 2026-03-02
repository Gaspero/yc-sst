import {
  ComponentResourceOptions,
  Input,
  Output,
  output,
} from "@pulumi/pulumi";
import * as yandex from "@pulumi/yandex";
import { Component, Transform, transform } from "../component";
import { Link } from "../link.js";

export interface VpcSubnetArgs {
  /**
   * The availability zone for the subnet.
   * @example
   * ```js
   * {
   *   zone: "ru-central1-a"
   * }
   * ```
   */
  zone: Input<string>;
  /**
   * The CIDR blocks for the subnet.
   * @example
   * ```js
   * {
   *   cidrBlocks: ["10.0.0.0/24"]
   * }
   * ```
   */
  cidrBlocks: Input<Input<string>[]>;
}

export interface VpcArgs {
  /**
   * Description of the VPC.
   * @example
   * ```js
   * {
   *   description: "My VPC"
   * }
   * ```
   */
  description?: Input<string>;
  /**
   * Subnets to create in the VPC.
   * @example
   * ```js
   * {
   *   subnets: [
   *     { zone: "ru-central1-a", cidrBlocks: ["10.0.0.0/24"] },
   *     { zone: "ru-central1-b", cidrBlocks: ["10.0.1.0/24"] }
   *   ]
   * }
   * ```
   */
  subnets?: VpcSubnetArgs[];
  /**
   * [Transform](/docs/components/#transform) how this component creates its underlying
   * resources.
   */
  transform?: {
    /**
     * Transform the VPC Network resource.
     */
    network?: Transform<yandex.VpcNetworkArgs>;
    /**
     * Transform the VPC Subnet resources.
     */
    subnet?: Transform<yandex.VpcSubnetArgs>;
  };
}

/**
 * The `Vpc` component lets you create a [Yandex Cloud VPC Network](https://cloud.yandex.com/docs/vpc/concepts/network#network).
 *
 * @example
 *
 * #### Minimal example
 *
 * ```ts title="sst.config.ts"
 * const vpc = new sst.yc.Vpc("MyVpc");
 * ```
 *
 * #### With subnets
 *
 * ```ts title="sst.config.ts"
 * const vpc = new sst.yc.Vpc("MyVpc", {
 *   subnets: [
 *     { zone: "ru-central1-a", cidrBlocks: ["10.0.0.0/24"] },
 *     { zone: "ru-central1-b", cidrBlocks: ["10.0.1.0/24"] }
 *   ]
 * });
 * ```
 */
export class Vpc extends Component implements Link.Linkable {
  private network: yandex.VpcNetwork;
  private subnets: yandex.VpcSubnet[] = [];

  constructor(
    name: string,
    args?: VpcArgs,
    opts?: ComponentResourceOptions,
  ) {
    super(__pulumiType, name, args, opts);

    const parent = this;

    const network = createNetwork();
    this.network = network;

    const subnets = createSubnets();
    this.subnets = subnets;

    function createNetwork() {
      return new yandex.VpcNetwork(
        ...transform(
          args?.transform?.network,
          `${name}Network`,
          {
            description: args?.description,
          },
          { parent },
        ),
      );
    }

    function createSubnets(): yandex.VpcSubnet[] {
      if (!args?.subnets) return [];

      return args.subnets.map((subnetArgs, i) => {
        const subnet = subnetArgs as VpcSubnetArgs;
        return new yandex.VpcSubnet(
          ...transform(
            args?.transform?.subnet,
            `${name}Subnet${i}`,
            {
              networkId: network.id,
              zone: subnet.zone,
              v4CidrBlocks: subnet.cidrBlocks,
            },
            { parent },
          ),
        );
      });
    }
  }

  /**
   * When you link a VPC to another resource, you can access the VPC's
   * properties.
   *
   * @internal
   */
  getSSTLink() {
    return {
      properties: {
        id: this.network.id,
        name: this.network.name,
      },
    };
  }

  /**
   * The ID of the VPC.
   */
  public get id(): Output<string> {
    return this.network.id;
  }

  /**
   * The name of the VPC.
   */
  public get name(): Output<string> {
    return this.network.name;
  }

  /**
   * The ID of the default security group.
   */
  public get defaultSecurityGroupId(): Output<string> {
    return this.network.defaultSecurityGroupId;
  }

  /**
   * The subnet IDs.
   */
  public get subnetIds(): Output<string[]> {
    return this.network.subnetIds;
  }

  /**
   * The underlying [resources](/docs/components/#nodes) this component creates.
   */
  public get nodes() {
    return {
      /**
       * The Yandex Cloud VPC Network.
       */
      network: this.network,
      /**
       * The Yandex Cloud VPC Subnets.
       */
      subnets: this.subnets,
    };
  }
}

const __pulumiType = "sst:yc:Vpc";
// @ts-expect-error
Vpc.__pulumiType = __pulumiType;
