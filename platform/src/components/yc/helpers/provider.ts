import { runtime } from "@pulumi/pulumi";
import { Provider } from "@pulumi/yandex";
import { lazy } from "../../../util/lazy";

const useProviderCache = lazy(() => new Map<string, Provider>());

export const useProvider = (folderId: string) => {
  const cache = useProviderCache();
  const existing = cache.get(folderId);
  if (existing) return existing;
  
  const config = runtime.allConfig();
  for (const key in config) {
    const value = config[key];
    delete config[key];
    const [prefix, real] = key.split(":");
    if (prefix !== "yandex") continue;

    try {
      config[real] = JSON.parse(value);
    } catch (e) {
      config[real] = value;
    }
  }
  
  const provider = new Provider(`YcProvider.sst.${folderId}`, {
    ...config,
    folderId,
  });
  
  cache.set(folderId, provider);
  return provider;
};
