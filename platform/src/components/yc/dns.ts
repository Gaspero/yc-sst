import {
  ComponentResourceOptions,
  Input,
  Output,
} from "@pulumi/pulumi";
import * as yandex from "@pulumi/yandex";
import { Component, Transform, transform } from "../component";
import { Link } from "../link.js";

export interface DnsRecordArgs {
  /**
   * The DNS record type (e.g., A, AAAA, CNAME, MX, TXT).
   * @example
   * ```js
   * {
   *   type: "A"
   * }
   * ```
   */
  type: Input<string>;
  /**
   * The TTL (time-to-live) of the record in seconds.
   * @default `300`
   * @example
   * ```js
   * {
   *   ttl: 600
   * }
   * ```
   */
  ttl?: Input<number>;
  /**
   * The data for the record.
   * @example
   * ```js
   * {
   *   datas: ["10.0.0.1"]
   * }
   * ```
   */
  datas: Input<Input<string>[]>;
  /**
   * The name for the record. If not set, the zone name will be used.
   * @example
   * ```js
   * {
   *   name: "www"
   * }
   * ```
   */
  name?: Input<string>;
}

export interface DnsArgs {
  /**
   * The DNS zone name (must end with a dot).
   * @example
   * ```js
   * {
   *   zone: "example.com."
   * }
   * ```
   */
  zone: Input<string>;
  /**
   * Whether the zone is public (exposed to the Internet).
   * @default `true`
   * @example
   * ```js
   * {
   *   public: false
   * }
   * ```
   */
  public?: Input<boolean>;
  /**
   * Description of the DNS zone.
   * @example
   * ```js
   * {
   *   description: "My DNS zone"
   * }
   * ```
   */
  description?: Input<string>;
  /**
   * Records to create in the zone.
   * @example
   * ```js
   * {
   *   records: [
   *     { type: "A", datas: ["10.0.0.1"] },
   *     { type: "CNAME", name: "www", datas: ["example.com."] }
   *   ]
   * }
   * ```
   */
  records?: DnsRecordArgs[];
  /**
   * [Transform](/docs/components/#transform) how this component creates its underlying
   * resources.
   */
  transform?: {
    /**
     * Transform the DNS Zone resource.
     */
    zone?: Transform<yandex.DnsZoneArgs>;
    /**
     * Transform the DNS Record Set resources.
     */
    record?: Transform<yandex.DnsRecordSetArgs>;
  };
}

/**
 * The `Dns` component lets you create a [Yandex Cloud DNS Zone](https://cloud.yandex.com/docs/dns/concepts/dns-zone).
 *
 * @example
 *
 * #### Minimal example
 *
 * ```ts title="sst.config.ts"
 * const dns = new sst.yc.Dns("MyDns", {
 *   zone: "example.com."
 * });
 * ```
 *
 * #### With records
 *
 * ```ts title="sst.config.ts"
 * const dns = new sst.yc.Dns("MyDns", {
 *   zone: "example.com.",
 *   records: [
 *     { type: "A", datas: ["10.0.0.1"] },
 *     { type: "CNAME", name: "www", datas: ["example.com."] }
 *   ]
 * });
 * ```
 *
 * #### Private zone
 *
 * ```ts title="sst.config.ts"
 * const dns = new sst.yc.Dns("MyDns", {
 *   zone: "example.com.",
 *   public: false
 * });
 * ```
 */
export class Dns extends Component implements Link.Linkable {
  private zone: yandex.DnsZone;
  private records: yandex.DnsRecordSet[] = [];

  constructor(
    name: string,
    args: DnsArgs,
    opts?: ComponentResourceOptions,
  ) {
    super(__pulumiType, name, args, opts);

    const parent = this;

    const dnsZone = createZone();
    this.zone = dnsZone;

    const records = createRecords();
    this.records = records;

    function createZone() {
      return new yandex.DnsZone(
        ...transform(
          args?.transform?.zone,
          `${name}Zone`,
          {
            zone: args.zone,
            public: args.public ?? true,
            description: args.description,
          },
          { parent },
        ),
      );
    }

    function createRecords(): yandex.DnsRecordSet[] {
      if (!args?.records) return [];

      return args.records.map((recordArgs, i) => {
        return new yandex.DnsRecordSet(
          ...transform(
            args?.transform?.record,
            `${name}Record${i}`,
            {
              zoneId: dnsZone.id,
              type: recordArgs.type,
              ttl: recordArgs.ttl ?? 300,
              datas: recordArgs.datas,
              name: recordArgs.name,
            },
            { parent },
          ),
        );
      });
    }
  }

  /**
   * When you link a DNS zone to another resource, you can access the zone's
   * properties.
   *
   * @internal
   */
  getSSTLink() {
    return {
      properties: {
        id: this.zone.id,
        name: this.zone.name,
        zone: this.zone.zone,
      },
    };
  }

  /**
   * The ID of the DNS zone.
   */
  public get id(): Output<string> {
    return this.zone.id;
  }

  /**
   * The name of the DNS zone.
   */
  public get name(): Output<string> {
    return this.zone.name;
  }

  /**
   * The zone name.
   */
  public get zoneName(): Output<string> {
    return this.zone.zone;
  }

  /**
   * The underlying [resources](/docs/components/#nodes) this component creates.
   */
  public get nodes() {
    return {
      /**
       * The Yandex Cloud DNS Zone.
       */
      zone: this.zone,
      /**
       * The Yandex Cloud DNS Record Sets.
       */
      records: this.records,
    };
  }
}

const __pulumiType = "sst:yc:Dns";
// @ts-expect-error
Dns.__pulumiType = __pulumiType;
