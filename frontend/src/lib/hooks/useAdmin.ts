import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createAdminProduct,
  deleteAdminProduct,
  listAdminProducts,
  listAdminUsers,
  setUserActive,
  updateAdminProduct,
} from "@/lib/api/admin";
import type {
  CreateProductRequest,
  UpdateProductRequest,
} from "@/lib/schemas";

// ----- Users -----

export function useAdminUsers() {
  return useQuery({
    queryKey: ["admin", "users"],
    queryFn: listAdminUsers,
    retry: false,
  });
}

export function useSetUserActive() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { userId: string; isActive: boolean }) =>
      setUserActive(vars.userId, vars.isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });
}

// ----- Products -----

export function useAdminProducts() {
  return useQuery({
    queryKey: ["admin", "products"],
    queryFn: listAdminProducts,
    retry: false,
  });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateProductRequest) => createAdminProduct(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { productId: number; body: UpdateProductRequest }) =>
      updateAdminProduct(vars.productId, vars.body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (productId: number) => deleteAdminProduct(productId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
  });
}
