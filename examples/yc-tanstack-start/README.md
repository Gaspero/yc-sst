# Yandex Cloud TanStack Start Example

This example demonstrates how to deploy a TanStack Start application to Yandex Cloud using serverless functions instead of containers.

## Setup

1. **Configure Yandex Cloud credentials**:

   ```bash
   export YC_CLOUD_ID=<your-cloud-id>
   export YC_FOLDER_ID=<your-folder-id>
   export YC_TOKEN=<your-oauth-token>
   ```

2. **Install dependencies**:

   ```bash
   cd examples/yc-tanstack-start
   bun install
   ```

3. **Run locally** (optional):

   ```bash
   sst dev
   ```

4. **Deploy to production**:

   ```bash
   sst deploy
   ```

## Features

- **Serverless Functions**: Deployed as Yandex Cloud Functions instead of containers
- **Static Assets**: Automatically uploaded to Yandex Storage Bucket
- **Nitro Integration**: Uses the `aws-lambda` preset which is compatible with Yandex Cloud
- **Environment Variables**: Supports custom environment variables
- **Service Account Integration**: Supports service account permissions

## Configuration

The example uses `vite.config.ts` with the following configuration:

```typescript
nitro: {
  preset: 'aws-lambda',
  awsLambda: {
    streaming: true
  }
}
```

This Nitro configuration is compatible with Yandex Cloud Serverless Functions.

## Deployment

The deployment creates:
- A Yandex Cloud Function for the server-side rendering
- A Yandex Storage Bucket for static assets
- Necessary permissions for the function to access the bucket

## URL

After deployment, you'll get a URL pointing to the Yandex Storage Bucket website endpoint where your TanStack Start app is served.

## Development

For development, run:

```bash
sst dev
```

This will start the TanStack Start app in development mode with hot reload.

## Cleanup

To remove the deployed resources:

```bash
sst remove
```