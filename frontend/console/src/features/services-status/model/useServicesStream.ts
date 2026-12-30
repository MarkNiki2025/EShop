import { serviceStateStreamSchemas } from "@eshop/shared/contracts";
import { connectEventStream } from "@eshop/shared/frontend";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { operatorQueryOptions } from "@/entities/operator/operator.queries";
import { servicesQueryOptions } from "@/entities/service/service.queries";

type ServicesStream = { isLost: boolean };

export function useServicesStream(): ServicesStream {
  const queryClient = useQueryClient();
  const [isLost, setIsLost] = useState(false);

  useEffect(
    () =>
      connectEventStream({
        url: `${process.env.NEXT_PUBLIC_API_URL}/ops/services/stream`,
        schemas: serviceStateStreamSchemas,
        handlers: {
          "services.state": (services) =>
            queryClient.setQueryData(servicesQueryOptions.queryKey, services),
        },
        onOpen: () => {
          setIsLost(false);
          void queryClient.invalidateQueries(servicesQueryOptions);
        },
        onLost: () => setIsLost(true),
        beforeReconnect: () =>
          queryClient.prefetchQuery({ ...operatorQueryOptions, staleTime: 0 }),
      }),
    [queryClient],
  );

  return { isLost };
}
