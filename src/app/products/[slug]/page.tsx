import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BRAND_CONFIG, formatPrice } from "@/config/brand";
import { getProductBySlug } from "@/modules/catalog/application/get-product-by-slug";
import { listProducts } from "@/modules/catalog/application/list-products";
import { ProductSlugSchema } from "@/modules/catalog/schemas/product.schema";
import { ProductDetailClient } from "@/components/catalog/ProductDetailClient";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const products = await listProducts();
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const parsedSlug = ProductSlugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    return { title: "Producto no encontrado" };
  }

  const product = await getProductBySlug(parsedSlug.data);
  if (!product) {
    return { title: "Producto no encontrado" };
  }

  return {
    title: product.name,
    description: `${product.shortDescription} — ${formatPrice(product.priceCents)} ${BRAND_CONFIG.currency}`,
    openGraph: {
      title: `${product.name} | ${BRAND_CONFIG.name}`,
      description: product.shortDescription,
      images: product.images[0] ? [{ url: product.images[0] }] : [],
    },
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const parsedSlug = ProductSlugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    notFound();
  }

  const product = await getProductBySlug(parsedSlug.data);
  if (!product) {
    notFound();
  }

  return <ProductDetailClient product={product} />;
}
