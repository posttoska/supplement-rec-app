import { useQuery } from "@tanstack/react-query";
import { listCategories, getCategory } from "@/lib/api/categories";

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: listCategories,
  });
}

export function useCategory(slug: string | undefined) {
  return useQuery({
    queryKey: ["category", slug],
    queryFn: () => getCategory(slug!),
    enabled: !!slug,
    retry: false,
  });
}
