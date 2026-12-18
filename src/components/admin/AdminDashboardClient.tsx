"use client";

import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  FolderTree,
  LogOut,
  Minus,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { formatPrice } from "@/config/brand";
import { stripInternalCodeFromText } from "@/modules/catalog/domain/format-public-text";
import type {
  AdminProductRecord,
  Category,
  CategoryRecord,
} from "@/modules/catalog/domain/types";
import { getCategoryLabel } from "@/modules/catalog/schemas/product.schema";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export interface AdminDashboardClientProps {
  initialProducts: AdminProductRecord[];
  initialCategories: CategoryRecord[];
  csrfToken: string;
  loginPath: string;
  storefrontUrl: string;
  adminUser: {
    email: string;
    fullName: string;
    role: "admin" | "editor";
  };
}

type AdminTab = "products" | "categories";
type StatusFilter = "all" | "in_stock" | "out_of_stock" | "hidden";
type SortColumn = "name" | "sku" | "category" | "price" | "stock";
type SortDirection = "asc" | "desc";

interface ProductFormState {
  id: string | null;
  variantId: string | null;
  name: string;
  description: string;
  category: Category;
  sku: string;
  size: string;
  priceUsd: string;
  stock: string;
  image: string;
  featured: boolean;
  isActive: boolean;
}

interface CategoryFormState {
  id: string | null;
  name: string;
  slug: string;
  displayOrder: string;
}

function slugifyCategoryName(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function AdminDashboardClient({
  initialProducts,
  initialCategories,
  csrfToken,
  loginPath,
  storefrontUrl,
  adminUser,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("products");
  const [products, setProducts] = useState<AdminProductRecord[]>(initialProducts);
  const [categories, setCategories] = useState<CategoryRecord[]>(initialCategories);

  // Products DataTable state
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortCol, setSortCol] = useState<SortColumn>("sku");
  const [sortDir, setSortDir] = useState<SortDirection>("asc");
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productForm, setProductForm] = useState<ProductFormState>(() => ({
    id: null,
    variantId: null,
    name: "",
    description: "",
    category: initialCategories[0]?.slug ?? "dresses",
    sku: "",
    size: "Unitalla",
    priceUsd: "20.00",
    stock: "1",
    image: "/images/products/category-accessories.svg",
    featured: false,
    isActive: true,
  }));
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Category modal state
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryForm, setCategoryForm] = useState<CategoryFormState>({
    id: null,
    name: "",
    slug: "",
    displayOrder: "1",
  });
  const [slugTouched, setSlugTouched] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);

  const categoryLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of categories) {
      map[c.slug] = c.name;
    }
    return map;
  }, [categories]);

  const categoryProductCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of products) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    return counts;
  }, [products]);

  const stats = useMemo(() => {
    const active = products.filter((p) => p.isActive);
    let inStock = 0;
    let singleUnit = 0;
    let outOfStock = 0;
    for (const p of active) {
      const total = p.variants.reduce((acc, v) => acc + v.stock, 0);
      if (total <= 0) outOfStock += 1;
      else {
        inStock += 1;
        if (total === 1) singleUnit += 1;
      }
    }
    return { total: products.length, inStock, singleUnit, outOfStock };
  }, [products]);

  const filteredAndSortedProducts = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = products.filter((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;

      const stockTotal = p.variants.reduce((sum, v) => sum + v.stock, 0);
      if (statusFilter === "in_stock" && (!p.isActive || stockTotal <= 0)) return false;
      if (statusFilter === "out_of_stock" && (!p.isActive || stockTotal > 0)) return false;
      if (statusFilter === "hidden" && p.isActive) return false;

      if (!q) return true;
      const skus = p.variants.map((v) => v.sku.toLowerCase()).join(" ");
      const catName = getCategoryLabel(p.category, categoryLabelMap).toLowerCase();
      return (
        p.name.toLowerCase().includes(q) || skus.includes(q) || catName.includes(q)
      );
    });

    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0;
      switch (sortCol) {
        case "name":
          cmp = a.name.localeCompare(b.name, "es");
          break;
        case "sku":
          cmp = (a.variants[0]?.sku ?? "").localeCompare(b.variants[0]?.sku ?? "");
          break;
        case "category":
          cmp = getCategoryLabel(a.category, categoryLabelMap).localeCompare(
            getCategoryLabel(b.category, categoryLabelMap),
            "es",
          );
          break;
        case "price":
          cmp = a.priceCents - b.priceCents;
          break;
        case "stock": {
          const sa = a.variants.reduce((acc, v) => acc + v.stock, 0);
          const sb = b.variants.reduce((acc, v) => acc + v.stock, 0);
          cmp = sa - sb;
          break;
        }
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return sorted;
  }, [products, search, categoryFilter, statusFilter, sortCol, sortDir, categoryLabelMap]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedProducts.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * pageSize;
  const paginatedProducts = filteredAndSortedProducts.slice(pageStart, pageStart + pageSize);

  const handleSort = (col: SortColumn) => {
    if (sortCol === col) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
    setCurrentPage(1);
  };

  const renderSortIcon = (col: SortColumn) => {
    if (sortCol !== col) return <ArrowUpDown className="h-3 w-3 opacity-50" />;
    return sortDir === "asc" ? (
      <ArrowUp className="h-3 w-3 text-[var(--brand-primary)]" />
    ) : (
      <ArrowDown className="h-3 w-3 text-[var(--brand-primary)]" />
    );
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", {
      method: "POST",
      headers: { "x-csrf-token": csrfToken },
    });
    router.push(loginPath);
    router.refresh();
  };

  const handleAdjustStock = async (product: AdminProductRecord, delta: number) => {
    const primaryVariant = product.variants[0];
    if (!primaryVariant) return;

    setBusyId(product.id);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": csrfToken,
        },
        body: JSON.stringify({ variantId: primaryVariant.id, stockDelta: delta }),
      });

      const data = (await res.json()) as { product?: AdminProductRecord; error?: string };
      if (!res.ok || !data.product) {
        setFeedback({ type: "err", text: data.error ?? "No se pudo actualizar el stock" });
      } else {
        setProducts((prev) => prev.map((item) => (item.id === product.id ? data.product! : item)));
      }
    } catch {
      setFeedback({ type: "err", text: "Error de conexión" });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (product: AdminProductRecord) => {
    setBusyId(product.id);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": csrfToken,
        },
        body: JSON.stringify({ isActive: !product.isActive }),
      });

      const data = (await res.json()) as { product?: AdminProductRecord; error?: string };
      if (!res.ok || !data.product) {
        setFeedback({ type: "err", text: data.error ?? "No se pudo cambiar visibilidad" });
      } else {
        setProducts((prev) => prev.map((item) => (item.id === product.id ? data.product! : item)));
      }
    } catch {
      setFeedback({ type: "err", text: "Error de conexión" });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteProduct = async (product: AdminProductRecord) => {
    const confirmed = window.confirm(
      `¿Eliminar definitivamente "${product.name}"? Esta acción no se puede deshacer.`,
    );
    if (!confirmed) return;

    setBusyId(product.id);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "DELETE",
        headers: { "x-csrf-token": csrfToken },
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setFeedback({ type: "err", text: data.error ?? "No se pudo eliminar el producto" });
      } else {
        setProducts((prev) => prev.filter((item) => item.id !== product.id));
        setFeedback({ type: "ok", text: `Producto "${product.name}" eliminado.` });
      }
    } catch {
      setFeedback({ type: "err", text: "Error de conexión" });
    } finally {
      setBusyId(null);
    }
  };

  const openCreateProductModal = () => {
    setProductForm({
      id: null,
      variantId: null,
      name: "",
      description: "",
      category: categories[0]?.slug ?? "dresses",
      sku: "",
      size: "Unitalla",
      priceUsd: "20.00",
      stock: "1",
      image: "/images/products/category-accessories.svg",
      featured: false,
      isActive: true,
    });
    setUploadNotice(null);
    setProductModalOpen(true);
  };

  const openEditProductModal = (product: AdminProductRecord) => {
    const v = product.variants[0];
    setProductForm({
      id: product.id,
      variantId: v?.id ?? null,
      name: product.name,
      description: stripInternalCodeFromText(product.description),
      category: product.category,
      sku: v?.sku ?? "",
      size: v?.size ?? "Unitalla",
      priceUsd: (product.priceCents / 100).toFixed(2),
      stock: String(v?.stock ?? 0),
      image: product.images[0] ?? "/images/products/category-accessories.svg",
      featured: product.featured,
      isActive: product.isActive,
    });
    setUploadNotice(null);
    setProductModalOpen(true);
  };

  const handleUploadImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const inputEl = event.target;
    const file = inputEl.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadNotice(null);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        headers: { "x-csrf-token": csrfToken },
        body: formData,
      });

      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        const errorMessage = data.error ?? "Error al subir imagen";
        setUploadNotice({ type: "err", text: errorMessage });
        setFeedback({ type: "err", text: errorMessage });
      } else {
        setProductForm((prev) => ({ ...prev, image: data.url! }));
        setUploadNotice({
          type: "ok",
          text: "Imagen subida. Haz clic en Guardar cambios para aplicarla.",
        });
      }
    } catch {
      const netError = "Error de red subiendo imagen";
      setUploadNotice({ type: "err", text: netError });
      setFeedback({ type: "err", text: netError });
    } finally {
      setUploading(false);
      inputEl.value = "";
    }
  };

  const handleSaveProduct = async (event: FormEvent) => {
    event.preventDefault();
    setSavingProduct(true);
    setFeedback(null);

    const parsedUsd = Number.parseFloat(productForm.priceUsd);
    const priceCents = Number.isFinite(parsedUsd) ? Math.round(parsedUsd * 100) : 0;
    const stock = Number.parseInt(productForm.stock, 10);
    const trimmedDescription = productForm.description.trim();
    const derivedShortDescription =
      trimmedDescription.length > 260
        ? `${trimmedDescription.slice(0, 257).trimEnd()}...`
        : trimmedDescription;
    const descriptionFields =
      trimmedDescription.length >= 2
        ? { description: trimmedDescription, shortDescription: derivedShortDescription }
        : {};

    try {
      if (productForm.id) {
        const res = await fetch(`/api/admin/products/${productForm.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-csrf-token": csrfToken,
          },
          body: JSON.stringify({
            name: productForm.name,
            ...descriptionFields,
            category: productForm.category,
            priceCents,
            image: productForm.image,
            featured: productForm.featured,
            isActive: productForm.isActive,
            ...(productForm.variantId ? { variantId: productForm.variantId } : {}),
            sku: productForm.sku,
            size: productForm.size,
            stock: Number.isFinite(stock) ? stock : 0,
          }),
        });

        const data = (await res.json()) as { product?: AdminProductRecord; error?: string };
        if (!res.ok || !data.product) {
          setFeedback({ type: "err", text: data.error ?? "Error al guardar cambios" });
          setSavingProduct(false);
          return;
        }
        setProducts((prev) =>
          prev.map((item) => (item.id === productForm.id ? data.product! : item)),
        );
        setFeedback({ type: "ok", text: "Producto actualizado correctamente" });
      } else {
        const res = await fetch("/api/admin/products", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-csrf-token": csrfToken,
          },
          body: JSON.stringify({
            name: productForm.name,
            ...descriptionFields,
            category: productForm.category,
            priceCents,
            image: productForm.image,
            sku: productForm.sku,
            size: productForm.size,
            stock: Number.isFinite(stock) ? stock : 0,
            featured: productForm.featured,
          }),
        });

        const data = (await res.json()) as { product?: AdminProductRecord; error?: string };
        if (!res.ok || !data.product) {
          setFeedback({ type: "err", text: data.error ?? "Error al crear producto" });
          setSavingProduct(false);
          return;
        }
        setProducts((prev) => [data.product!, ...prev]);
        setCurrentPage(1);
        setFeedback({ type: "ok", text: "Producto creado en PostgreSQL" });
      }

      setProductModalOpen(false);
    } catch {
      setFeedback({ type: "err", text: "Error de red al guardar" });
    } finally {
      setSavingProduct(false);
    }
  };

  // Categories CRUD handlers
  const openCreateCategoryModal = () => {
    const nextOrder =
      categories.reduce((max, item) => Math.max(max, item.displayOrder), 0) + 1;
    setCategoryForm({
      id: null,
      name: "",
      slug: "",
      displayOrder: String(nextOrder),
    });
    setSlugTouched(false);
    setCategoryModalOpen(true);
  };

  const openEditCategoryModal = (cat: CategoryRecord) => {
    setCategoryForm({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      displayOrder: String(cat.displayOrder),
    });
    setSlugTouched(true);
    setCategoryModalOpen(true);
  };

  const handleSaveCategory = async (event: FormEvent) => {
    event.preventDefault();
    setSavingCategory(true);
    setFeedback(null);

    const displayOrder = Number.parseInt(categoryForm.displayOrder, 10);

    try {
      if (categoryForm.id) {
        const prevCategory = categories.find((c) => c.id === categoryForm.id);
        const res = await fetch(`/api/admin/categories/${categoryForm.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-csrf-token": csrfToken,
          },
          body: JSON.stringify({
            name: categoryForm.name,
            slug: categoryForm.slug,
            displayOrder: Number.isFinite(displayOrder) ? displayOrder : 0,
          }),
        });

        const data = (await res.json()) as { category?: CategoryRecord; error?: string };
        if (!res.ok || !data.category) {
          setFeedback({ type: "err", text: data.error ?? "Error al editar categoría" });
          setSavingCategory(false);
          return;
        }

        const updatedCat = data.category;
        setCategories((prev) =>
          prev
            .map((item) => (item.id === updatedCat.id ? updatedCat : item))
            .sort((a, b) => a.displayOrder - b.displayOrder),
        );

        // If slug changed, sync local products state too
        if (prevCategory && prevCategory.slug !== updatedCat.slug) {
          setProducts((prev) =>
            prev.map((p) =>
              p.category === prevCategory.slug ? { ...p, category: updatedCat.slug } : p,
            ),
          );
        }

        setFeedback({ type: "ok", text: `Categoría "${updatedCat.name}" actualizada` });
      } else {
        const res = await fetch("/api/admin/categories", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-csrf-token": csrfToken,
          },
          body: JSON.stringify({
            name: categoryForm.name,
            ...(categoryForm.slug.trim() ? { slug: categoryForm.slug.trim() } : {}),
            displayOrder: Number.isFinite(displayOrder) ? displayOrder : 0,
          }),
        });

        const data = (await res.json()) as { category?: CategoryRecord; error?: string };
        if (!res.ok || !data.category) {
          setFeedback({ type: "err", text: data.error ?? "Error al crear categoría" });
          setSavingCategory(false);
          return;
        }

        setCategories((prev) =>
          [...prev, data.category!].sort((a, b) => a.displayOrder - b.displayOrder),
        );
        setFeedback({ type: "ok", text: `Categoría "${data.category.name}" creada` });
      }

      setCategoryModalOpen(false);
    } catch {
      setFeedback({ type: "err", text: "Error de red guardando categoría" });
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat: CategoryRecord) => {
    const count = categoryProductCounts[cat.slug] ?? 0;
    if (count > 0) {
      setFeedback({
        type: "err",
        text: `No puedes eliminar "${cat.name}" porque tiene ${count} producto(s) asignado(s).`,
      });
      return;
    }

    const confirmed = window.confirm(`¿Eliminar la categoría "${cat.name}"?`);
    if (!confirmed) return;

    setBusyId(cat.id);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/categories/${cat.id}`, {
        method: "DELETE",
        headers: { "x-csrf-token": csrfToken },
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setFeedback({ type: "err", text: data.error ?? "No se pudo eliminar categoría" });
      } else {
        setCategories((prev) => prev.filter((item) => item.id !== cat.id));
        setFeedback({ type: "ok", text: `Categoría "${cat.name}" eliminada.` });
      }
    } catch {
      setFeedback({ type: "err", text: "Error de red al eliminar categoría" });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Admin Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-3">
          <Image
            src="/images/brand/noxus-logo.png"
            alt="NOXUS store"
            width={114}
            height={38}
            className="h-7 w-auto object-contain"
          />
          <Badge variant="accent">Admin</Badge>
          <span className="hidden text-xs text-[var(--text-secondary)] md:inline">
            {adminUser.email} ({adminUser.role})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={storefrontUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[#343434] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Ver tienda
          </a>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="h-3.5 w-3.5" />
            Cerrar sesión
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-secondary)]">Total piezas</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-secondary)]">Disponibles</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-400">
            {stats.inStock}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-secondary)]">Pieza única</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-amber-300">
            {stats.singleUnit}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-secondary)]">Agotados</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-red-400">
            {stats.outOfStock}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-5 flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("products")}
          className={[
            "inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors",
            activeTab === "products"
              ? "bg-[var(--brand-primary)] text-[#F2F2F2]"
              : "border border-[var(--border-subtle)] bg-[#2d2d2d] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
          ].join(" ")}
        >
          <Package className="h-4 w-4" />
          Productos ({products.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("categories")}
          className={[
            "inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors",
            activeTab === "categories"
              ? "bg-[var(--brand-primary)] text-[#F2F2F2]"
              : "border border-[var(--border-subtle)] bg-[#2d2d2d] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
          ].join(" ")}
        >
          <FolderTree className="h-4 w-4" />
          Categorías ({categories.length})
        </button>
      </div>

      {feedback ? (
        <div
          role="status"
          className={[
            "mt-4 flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-medium",
            feedback.type === "ok"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              : "border-red-500/40 bg-red-500/10 text-red-200",
          ].join(" ")}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer p-1 hover:opacity-75"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {activeTab === "products" ? (
        <>
          {/* DataTable Toolbar */}
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <div className="w-full sm:max-w-xs">
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Buscar por nombre o código..."
                  leadingIcon={<Search className="h-4 w-4" />}
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filtrar categoría"
                className="h-11 rounded-lg border border-[var(--border-subtle)] bg-[#343434] px-3 text-xs font-medium text-[var(--text-primary)]"
              >
                <option value="all">Todas las categorías</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as StatusFilter);
                  setCurrentPage(1);
                }}
                aria-label="Filtrar estado"
                className="h-11 rounded-lg border border-[var(--border-subtle)] bg-[#343434] px-3 text-xs font-medium text-[var(--text-primary)]"
              >
                <option value="all">Todos los estados</option>
                <option value="in_stock">Disponibles</option>
                <option value="out_of_stock">Agotados</option>
                <option value="hidden">Ocultos</option>
              </select>

              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                aria-label="Filas por página"
                className="h-11 rounded-lg border border-[var(--border-subtle)] bg-[#343434] px-3 text-xs font-medium text-[var(--text-primary)]"
              >
                <option value={10}>10 por página</option>
                <option value={15}>15 por página</option>
                <option value={25}>25 por página</option>
                <option value={50}>50 por página</option>
              </select>
            </div>

            <Button variant="primary" size="md" onClick={openCreateProductModal}>
              <Plus className="h-4 w-4" />
              Nuevo producto
            </Button>
          </div>

          {/* Paginated DataTable */}
          <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[#1c1c1c] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort("name")}
                      className="inline-flex cursor-pointer items-center gap-1.5 hover:text-[var(--text-primary)]"
                    >
                      Pieza {renderSortIcon("name")}
                    </button>
                  </th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort("sku")}
                      className="inline-flex cursor-pointer items-center gap-1.5 hover:text-[var(--text-primary)]"
                    >
                      Código {renderSortIcon("sku")}
                    </button>
                  </th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort("category")}
                      className="inline-flex cursor-pointer items-center gap-1.5 hover:text-[var(--text-primary)]"
                    >
                      Categoría {renderSortIcon("category")}
                    </button>
                  </th>
                  <th className="px-3 py-3">Talla</th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort("price")}
                      className="inline-flex cursor-pointer items-center gap-1.5 hover:text-[var(--text-primary)]"
                    >
                      Precio {renderSortIcon("price")}
                    </button>
                  </th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort("stock")}
                      className="inline-flex cursor-pointer items-center gap-1.5 hover:text-[var(--text-primary)]"
                    >
                      Stock {renderSortIcon("stock")}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {paginatedProducts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-12 text-center text-sm text-[var(--text-secondary)]"
                    >
                      No hay productos que coincidan con el filtro actual.
                    </td>
                  </tr>
                ) : (
                  paginatedProducts.map((product) => {
                    const v = product.variants[0];
                    const stock = v?.stock ?? 0;
                    const busy = busyId === product.id;

                    return (
                      <tr
                        key={product.id}
                        className={[
                          "transition-colors hover:bg-[#2c2c2c]",
                          !product.isActive ? "opacity-50" : "",
                        ].join(" ")}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[#343434]">
                              <Image
                                src={
                                  product.images[0] ?? "/images/products/category-accessories.svg"
                                }
                                alt={product.name}
                                fill
                                sizes="40px"
                                className="object-cover"
                              />
                            </div>
                            <span className="max-w-xs font-medium text-[var(--text-primary)] line-clamp-2">
                              {product.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3 font-mono text-[11px] text-[var(--text-secondary)]">
                          {v?.sku ?? "—"}
                        </td>
                        <td className="px-3 py-3">
                          <Badge variant="neutral">
                            {getCategoryLabel(product.category, categoryLabelMap)}
                          </Badge>
                        </td>
                        <td className="px-3 py-3">{v?.size ?? "—"}</td>
                        <td className="px-3 py-3 font-bold tabular-nums">
                          {formatPrice(product.priceCents)}
                        </td>
                        <td className="px-3 py-3">
                          <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[#1b1b1b] p-0.5">
                            <button
                              type="button"
                              disabled={busy || stock <= 0}
                              onClick={() => handleAdjustStock(product, -1)}
                              aria-label="Restar stock"
                              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded hover:bg-[#343434] disabled:opacity-35"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span
                              className={[
                                "min-w-6 text-center font-bold tabular-nums",
                                stock === 0 ? "text-red-400" : "text-[var(--text-primary)]",
                              ].join(" ")}
                            >
                              {stock}
                            </span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleAdjustStock(product, 1)}
                              aria-label="Sumar stock"
                              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded hover:bg-[#343434] disabled:opacity-35"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleToggleActive(product)}
                              title={
                                product.isActive ? "Ocultar de tienda" : "Mostrar en tienda"
                              }
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] hover:border-[var(--text-primary)]"
                            >
                              {product.isActive ? (
                                <Eye className="h-3.5 w-3.5 text-emerald-400" />
                              ) : (
                                <EyeOff className="h-3.5 w-3.5 text-zinc-400" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditProductModal(product)}
                              aria-label={`Editar ${product.name}`}
                              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 text-xs font-medium hover:border-[var(--text-primary)]"
                            >
                              <Pencil className="h-3 w-3" />
                              Editar
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDeleteProduct(product)}
                              aria-label={`Eliminar ${product.name}`}
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] text-red-400 hover:border-red-500 hover:bg-red-500/10 disabled:opacity-40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            {/* Pagination Footer */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[#1c1c1c] px-4 py-3 text-xs text-[var(--text-secondary)] sm:flex-row">
              <span className="tabular-nums">
                {filteredAndSortedProducts.length === 0
                  ? "0 resultados"
                  : `Mostrando ${pageStart + 1}–${Math.min(
                      pageStart + pageSize,
                      filteredAndSortedProducts.length,
                    )} de ${filteredAndSortedProducts.length} piezas`}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[#2d2d2d] px-2.5 font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Anterior
                </button>
                <span className="min-w-20 text-center font-medium tabular-nums text-[var(--text-primary)]">
                  Página {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[#2d2d2d] px-2.5 font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Siguiente
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* Categories CRUD Tab */
        <div className="mt-4 space-y-4">
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Gestión de Categorías
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Los cambios se reflejan automáticamente en los filtros de la tienda pública.
              </p>
            </div>
            <Button variant="primary" size="md" onClick={openCreateCategoryModal}>
              <Plus className="h-4 w-4" />
              Nueva categoría
            </Button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[#1c1c1c] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Orden</th>
                  <th className="px-4 py-3">Nombre visible</th>
                  <th className="px-4 py-3">Slug (URL/DB)</th>
                  <th className="px-4 py-3">Productos</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {categories.map((cat) => {
                  const prodCount = categoryProductCounts[cat.slug] ?? 0;
                  const busy = busyId === cat.id;

                  return (
                    <tr key={cat.id} className="transition-colors hover:bg-[#2c2c2c]">
                      <td className="px-4 py-3 font-mono tabular-nums text-[var(--text-secondary)]">
                        #{cat.displayOrder}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[var(--text-primary)]">
                        {cat.name}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[var(--text-secondary)]">
                        {cat.slug}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="neutral">{prodCount} piezas</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditCategoryModal(cat)}
                            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 text-xs font-medium hover:border-[var(--text-primary)]"
                          >
                            <Pencil className="h-3 w-3" />
                            Editar
                          </button>
                          <button
                            type="button"
                            disabled={busy || prodCount > 0}
                            title={
                              prodCount > 0
                                ? "Mueve o elimina los productos de esta categoría antes de borrarla"
                                : "Eliminar categoría"
                            }
                            onClick={() => handleDeleteCategory(cat)}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] text-red-400 hover:border-red-500 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Product Modal */}
      {productModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={() => setProductModalOpen(false)}
          />
          <div className="relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 className="font-display text-lg font-bold">
                {productForm.id ? "Editar producto" : "Nuevo producto"}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="cursor-pointer rounded p-1 text-[var(--text-secondary)] hover:bg-[#343434]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold">Nombre</label>
                <Input
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Ej. Corsé gótico con encaje..."
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label htmlFor="product-description" className="text-xs font-semibold">
                    Descripción
                  </label>
                  <span className="text-[11px] tabular-nums text-[var(--text-secondary)]">
                    {productForm.description.length}/2000
                  </span>
                </div>
                <textarea
                  id="product-description"
                  rows={3}
                  maxLength={2000}
                  value={productForm.description}
                  onChange={(e) => setProductForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe tela, detalles, corte o accesorios incluidos..."
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--brand-primary)] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Categoría</label>
                  <select
                    value={productForm.category}
                    onChange={(e) => setProductForm((p) => ({ ...p, category: e.target.value }))}
                    className="h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm text-[var(--text-primary)]"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Código (SKU)</label>
                  <Input
                    required
                    value={productForm.sku}
                    onChange={(e) => setProductForm((p) => ({ ...p, sku: e.target.value }))}
                    placeholder="Ej. V012"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Talla</label>
                  <Input
                    required
                    value={productForm.size}
                    onChange={(e) => setProductForm((p) => ({ ...p, size: e.target.value }))}
                    placeholder="S / M / Unitalla"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Precio (USD)</label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0.50"
                    required
                    value={productForm.priceUsd}
                    onChange={(e) => setProductForm((p) => ({ ...p, priceUsd: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Stock</label>
                  <Input
                    type="number"
                    min="0"
                    required
                    value={productForm.stock}
                    onChange={(e) => setProductForm((p) => ({ ...p, stock: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Imagen del producto</label>
                <div className="flex items-center gap-3">
                  <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[#343434]">
                    <Image
                      src={productForm.image}
                      alt="Vista previa"
                      fill
                      unoptimized
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[#343434] px-3 py-2 text-xs font-medium hover:border-[var(--text-primary)]">
                      <Upload className="h-3.5 w-3.5" />
                      {uploading ? "Subiendo..." : "Subir JPG / PNG / WebP"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        disabled={uploading}
                        onChange={handleUploadImage}
                      />
                    </label>
                    <Input
                      value={productForm.image}
                      onChange={(e) => setProductForm((p) => ({ ...p, image: e.target.value }))}
                      placeholder="/images/products/..."
                    />
                  </div>
                </div>
                {uploadNotice ? (
                  <p
                    role={uploadNotice.type === "err" ? "alert" : "status"}
                    className={[
                      "mt-2 rounded-lg border px-3 py-2 text-xs font-medium",
                      uploadNotice.type === "err"
                        ? "border-red-500/40 bg-red-500/10 text-red-300"
                        : "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
                    ].join(" ")}
                  >
                    {uploadNotice.text}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center gap-4 pt-1 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={productForm.featured}
                    onChange={(e) => setProductForm((p) => ({ ...p, featured: e.target.checked }))}
                    className="h-4 w-4 accent-[var(--brand-primary)]"
                  />
                  Destacado en catálogo
                </label>
                {productForm.id ? (
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={productForm.isActive}
                      onChange={(e) =>
                        setProductForm((p) => ({ ...p, isActive: e.target.checked }))
                      }
                      className="h-4 w-4 accent-[var(--brand-primary)]"
                    />
                    Visible en tienda
                  </label>
                ) : null}
              </div>

              <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
                <Button variant="ghost" onClick={() => setProductModalOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" variant="primary" disabled={savingProduct || uploading}>
                  {savingProduct ? "Guardando..." : "Guardar cambios"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Create / Edit Category Modal */}
      {categoryModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={() => setCategoryModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 className="font-display text-lg font-bold">
                {categoryForm.id ? "Editar categoría" : "Nueva categoría"}
              </h2>
              <button
                type="button"
                onClick={() => setCategoryModalOpen(false)}
                className="cursor-pointer rounded p-1 text-[var(--text-secondary)] hover:bg-[#343434]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold">Nombre visible</label>
                <Input
                  required
                  value={categoryForm.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setCategoryForm((prev) => ({
                      ...prev,
                      name: nextName,
                      slug: slugTouched ? prev.slug : slugifyCategoryName(nextName),
                    }));
                  }}
                  placeholder="Ej. Franelas Gráficas"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-semibold">Slug (inglés/URL)</label>
                  <Input
                    required
                    value={categoryForm.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setCategoryForm((prev) => ({ ...prev, slug: e.target.value }));
                    }}
                    placeholder="graphic-tees"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Orden</label>
                  <Input
                    type="number"
                    min="0"
                    required
                    value={categoryForm.displayOrder}
                    onChange={(e) =>
                      setCategoryForm((prev) => ({ ...prev, displayOrder: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
                <Button variant="ghost" onClick={() => setCategoryModalOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" variant="primary" disabled={savingCategory}>
                  {savingCategory ? "Guardando..." : "Guardar categoría"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
