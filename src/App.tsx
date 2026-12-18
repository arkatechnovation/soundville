import { useEffect, useMemo } from "react";
import { AdminLoginPage, AdminPage } from "./pages/admin";
import { DynamicServicePage } from "./pages/dynamicService";
import { HomePage } from "./pages/home";
import { CinemaPage, ProviderPage, SolutionsPage, SoundPage } from "./pages/modulesA";
import { CommercialPage, DesignPage, LuxuryPage, SystemPage } from "./pages/modulesB";
import { ProductDetailPage, ShopPage } from "./pages/shop";
import {
  AboutPage,
  ArticlePage,
  BlogPage,
  ContactPage,
  MissingPage,
  PolicyPage,
  ServicesPage,
} from "./pages/studio";
import { go, useRoute, useRouteSeoAndScroll, type Route } from "./router";
import { CmsProvider, useCms } from "./store/cms";
import { Chrome } from "./ui";

function ServiceRoute({ slug }: { slug: string }) {
  const { publishedServices } = useCms();
  const svc = publishedServices.find((s) => s.slug === slug);
  if (!svc) return <MissingPage />;
  if (!svc.customized && svc.builtinKey) {
    if (svc.builtinKey === "solutions") return <SolutionsPage />;
    if (svc.builtinKey === "cinema") return <CinemaPage />;
    if (svc.builtinKey === "sound") return <SoundPage />;
    if (svc.builtinKey === "provider") return <ProviderPage />;
    if (svc.builtinKey === "design") return <DesignPage />;
    if (svc.builtinKey === "commercial") return <CommercialPage />;
    if (svc.builtinKey === "luxury") return <LuxuryPage />;
    if (svc.builtinKey === "system") return <SystemPage />;
  }
  return <DynamicServicePage service={svc} />;
}

function PublicPage({ route }: { route: Route }) {
  if (route.name === "home") return <HomePage />;
  if (route.name === "about") return <AboutPage />;
  if (route.name === "services") return <ServicesPage />;
  if (route.name === "contact") return <ContactPage />;
  if (route.name === "policy") return <PolicyPage />;
  if (route.name === "shop") {
    return <ShopPage query={route.query} categorySlug={route.categorySlug} page={route.page} />;
  }
  if (route.name === "product") return <ProductDetailPage slug={route.slug} />;
  if (route.name === "blog") {
    return (
      <BlogPage
        page={route.page}
        categoryPath={route.categoryPath}
        tagSlug={route.tagSlug}
        author={route.author}
      />
    );
  }
  if (route.name === "article") return <ArticlePage slug={route.slug} />;
  if (route.name === "service") return <ServiceRoute slug={route.slug} />;
  return <MissingPage />;
}

function AppShell() {
  const { user, publishedProducts, publishedPosts, publishedServices, getSeoForUrl } = useCms();
  const ctx = useMemo(
    () => ({
      products: publishedProducts,
      posts: publishedPosts,
      services: publishedServices,
    }),
    [publishedProducts, publishedPosts, publishedServices],
  );
  const route = useRoute(ctx);
  useRouteSeoAndScroll(route, ctx, getSeoForUrl);

  useEffect(() => {
    if (route.name === "admin-login" && user) {
      go("/admin/", { replace: true });
    }
  }, [route.name, user]);

  if (route.name === "admin-login") {
    return user ? <AdminPage section="dashboard" /> : <AdminLoginPage />;
  }
  if (route.name === "admin") return <AdminPage section={route.section} />;

  // Keep ShopPage mounted across filter/category changes so the Three.js stage transitions smoothly
  const key =
    route.name === "service"
      ? `service-${route.slug}`
      : route.name === "article"
        ? `post-${route.slug}`
        : route.name === "product"
          ? `product-${route.slug}`
          : route.name === "blog"
            ? `blog-${route.categoryPath || route.tagSlug || route.author || "all"}-${route.page}`
            : route.name;

  return (
    <Chrome route={route}>
      <div key={key} className="page">
        <PublicPage route={route} />
      </div>
    </Chrome>
  );
}

export default function App() {
  return (
    <CmsProvider>
      <AppShell />
    </CmsProvider>
  );
}
