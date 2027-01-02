import { listEvents } from "@/features/campaigns/api";
import { listCollects } from "@/features/collects/api";
import { useAsyncResource } from "@/hooks/use-async-resource";

export function useMissionFormOptions() {
  const eventsResource = useAsyncResource(listEvents);
  const collectsResource = useAsyncResource(listCollects);

  return {
    events: eventsResource.data ?? [],
    eventsError: eventsResource.error,
    eventsLoading: eventsResource.loading,
    reloadEvents: eventsResource.reload,
    collects: collectsResource.data ?? [],
    collectsError: collectsResource.error,
    collectsLoading: collectsResource.loading,
    reloadCollects: collectsResource.reload,
  };
}
