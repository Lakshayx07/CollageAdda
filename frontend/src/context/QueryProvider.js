"use client";

import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { queryClient, createIDBPersister } from "../utils/queryClient";

export default function QueryProvider({ children }) {
  // Use a constant valid key for IndexedDB
  // v3: drop persisted empty explore-colleges cache from before seeding
  const persister = createIDBPersister("campusAdda_reactQueryCache_v3");

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
