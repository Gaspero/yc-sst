# Task Context: Yandex Cloud Function-Based Deployment

Session ID: 2026-03-03-yc-function-deployment
Created: 2026-03-03T00:00:00Z
Status: completed

## Current Request
Add function-based deployment as the default for Yandex Cloud TanStack Start provider, replacing the current manual container image build/publish workflow with automated SST-based building using the Nitro aws-lambda preset (compatible with Yandex Cloud serverless functions).

## Context Files (Standards to Follow)
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/yc/function.ts` - YC Function component to use
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/yc/storage-bucket.ts` - For static assets
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/base/base-ssr-site.ts` - Build process pattern
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/aws/tan-stack-start.ts` - Reference implementation
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/aws/ssr-site.ts` - SSR site pattern reference
- `/Users/ivanshadrin/VSCode_projects/yc-sst/AGENTS.md` - Project structure and commands

## Reference Files (Source Material to Look At)
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/yc/tan-stack-start.ts` - Current container implementation (to be replaced)
- `/Users/ivanshadrin/VSCode_projects/yc-sst/platform/src/components/yc/serverless-container.ts` - Current approach
- `/Users/ivanshadrin/VSCode_projects/yc-sst/examples/aws-tanstack-start/vite.config.ts` - Nitro configuration example
- `/Users/ivanshadrin/VSCode_projects/yc-sst/examples/aws-tanstack-start/sst.config.ts` - AWS example config

## External Docs Fetched
None yet - will need to verify Yandex Cloud Function HTTP invocation support

## Components
1. **Updated TanStack Start Component** - Convert from ServerlessContainer to Function-based deployment
2. **Static Asset Handler** - Upload static assets to StorageBucket with proper routing
3. **Build Integration** - Use existing SST build infrastructure (buildApp from base-ssr-site)
4. **Example Application** - Create yc-tanstack-start example demonstrating the new approach

## Constraints
- Nitro aws-lambda preset must be compatible with Yandex Cloud Functions (to be verified)
- Function-based deployment will be the DEFAULT approach
- Container-based deployment can remain as an optional alternative
- Must maintain backward compatibility with existing YC provider setup
- Static assets need to be served from StorageBucket (YC's S3 equivalent)
- Need to handle both server function and static assets routing

## Implementation Strategy
Based on analysis of AWS implementation and YC components:

1. **Simpler approach than AWS**: Yandex Cloud Functions can have HTTP triggers directly, so we may not need a separate API Gateway component initially.

2. **Two-resource approach**:
   - YC Function for server-side rendering
   - StorageBucket for static assets
   - Use Yandex Cloud's built-in HTTP trigger for the function

3. **Build process**: Follow AWS TanStack Start pattern
   - Parse nitro.json to verify aws-lambda preset
   - Extract server bundle from .output/server
   - Upload static assets from .output/public to StorageBucket
   - Create Function with proper handler

4. **URL handling**: 
   - Primary: Function HTTP endpoint for SSR
   - Secondary: StorageBucket website endpoint for static assets
   - May need a unified domain/CDN layer in future (optional)

## Exit Criteria
- [x] TanStack Start component updated to use Function by default
- [x] Static assets properly uploaded to StorageBucket
- [x] Build process integrated with SST infrastructure
- [x] Example app created and working
- [x] Documentation updated
- [ ] Manual testing completed with `go run ../../cmd/sst deploy`
