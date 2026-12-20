import { shouldUseMockData } from "./config";
import type { GenzServices } from "./contracts";
import { createFirestoreServices } from "./firestore";
import { createMockServices } from "./mock";

let singletonServices: GenzServices | null = null;

export function getServices(): GenzServices {
  if (!singletonServices) {
    singletonServices = shouldUseMockData()
      ? createMockServices()
      : createFirestoreServices();
  }
  return singletonServices;
}

export * from "./config";
export * from "./cloudinary";
export * from "./contracts";
export * from "./notifications";
export { createMockServices } from "./mock";
export { createFirestoreServices } from "./firestore";
