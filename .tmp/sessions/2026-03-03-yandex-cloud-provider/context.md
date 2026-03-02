# Task Context: Add Yandex Cloud Provider to SST

Session ID: 2026-03-03-yandex-cloud-provider
Created: 2026-03-03T12:00:00Z
Status: in_progress

## Current Request
Add Yandex Cloud as a first-class citizen to SST to deploy TanStack Start apps to Yandex Cloud using SST. The user chose to use the archived `@pulumi/yandex` provider (v0.13.0, last updated Feb 2022) despite the risks.

## Context Files (Standards to Follow)
- `/Users/ivanshadrin/VSCode_projects/yc-sst/AGENTS.md` - Project layout and commands
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/index.ts` - Provider exports pattern
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/config.ts` - Provider config system
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/cloudflare/index.ts` - Reference provider pattern
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/aws/index.ts` - Full provider example
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/aws/bucket.ts` - Component implementation pattern
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/aws/tan-stack-start.ts` - TanStack Start implementation
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/aws/helpers/provider.ts` - Provider helper pattern
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/package.json` - Dependencies pattern
- `/Users/ivanshadrin/VSCode_projects/yc-sst/pkg/server/resource/resource.go` - RPC resource registration
- `/Users/ivanshadrin/VSCode_projects/yc-sst/pkg/project/install.go` - Provider installation logic
- `/Users/ivanshadrin/VSCode_projects/yc-sst/pkg/js/js.go` - External packages config

## Reference Files (Source Material to Look At)
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/vercel/` - Minimal provider example
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/aws/function.ts` - Complex component with RPC
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/aws/ssr-site.ts` - SSR site base class
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/linkable.ts` - Linkable wrapper
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/link.ts` - Link implementation

## External Docs Fetched
### Pulumi Yandex Provider Status
- **Official provider**: `@pulumi/yandex` v0.13.0 - ARCHIVED (read-only since Oct 6, 2023)
- **Terraform upstream**: `yandex-cloud/terraform-provider-yandex` v0.190.0 - Actively maintained
- **Community fork**: No `@pulumiverse/yandex` exists

### Key Yandex Cloud Resources for TanStack Start
1. **Serverless**: `yandex.Function`, `yandex.ServerlessContainer`
2. **Networking**: `yandex.AlbLoadBalancer`, `yandex.ApiGateway`, `yandex.VpcNetwork`
3. **Storage**: `yandex.StorageBucket`, `yandex.ContainerRegistry`
4. **Database**: `yandex.YdbDatabaseServerless`, `yandex.MdbPostgresqlCluster`
5. **DNS**: `yandex.DnsZone`, `yandex.DnsRecordSet`
6. **IAM**: `yandex.IamServiceAccount`

## Components to Implement

### Phase 1: Foundation
1. **Provider Setup**
   - Add `@pulumi/yandex` to platform/package.json
   - Create `platform/src/components/yc/` directory structure
   - Create `platform/src/components/yc/index.ts` exports
   - Update `platform/src/components/index.ts` to export `yc`
   - Create provider helper `platform/src/components/yc/helpers/provider.ts`

2. **Core Components**
   - `yc.Function` - Serverless functions
   - `yc.StorageBucket` - Object storage
   - `yc.ServiceAccount` - IAM service accounts

### Phase 2: Networking
3. `yc.Vpc` - VPC network and subnets
4. `yc.ContainerRegistry` - Docker image registry
5. `yc.ServerlessContainer` - Container-based serverless

### Phase 3: Framework Support
6. `yc.TanStackStart` - TanStack Start deployment component
7. `yc.StaticSite` - Static site hosting
8. `yc.Dns` - DNS zone and records

### Phase 4: Integration
9. Update config.ts to support "yandex" as home provider
10. Add RPC resources if needed for custom operations
11. Create example app in examples/
12. Update documentation

## Constraints
1. Use archived `@pulumi/yandex` v0.13.0 provider (user accepted risk)
2. Follow existing SST component patterns from AWS/Cloudflare
3. Maintain TypeScript strict mode compliance
4. Ensure Pulumi resource naming conventions
5. Support SST's linking system for resource permissions

## Architecture Decisions
1. **Deployment Target**: Serverless Container (for TanStack Start flexibility)
2. **Load Balancing**: Application Load Balancer (ALB)
3. **Assets**: StorageBucket + CDN for static files
4. **Database**: YDB Serverless (can add PostgreSQL later)

## Exit Criteria
- [ ] `sst install` successfully installs `@pulumi/yandex`
- [ ] Basic components (`Function`, `StorageBucket`, `ServiceAccount`) work
- [ ] `yc.TanStackStart` deploys a TanStack Start app to Yandex Cloud
- [ ] Example app in `examples/yc-tanstack-start/` demonstrates usage
- [ ] `sst dev` works with Yandex Cloud resources
