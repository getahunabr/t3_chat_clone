import { useQuery } from "@tanstack/react-query";

export const useAIModels = () => {
  return useQuery({
    queryKey: ["ai"],
    queryFn: () => fetch("/api/ai/get-models").then((res) => res.json()),
  });
};
