/**
 * SeoHead Component
 * Manages dynamic meta tags, canonical URLs, and schema markup in the document head
 */

import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  PageMetadata,
  setPageMetadata,
  injectJsonLdSchema,
  generateOrganizationSchema,
  generateWebsiteSchema,
  generateBreadcrumbSchema,
  updateCanonicalUrl,
} from "@/lib/seoHelper";
import { getRouteMetadata, generateBreadcrumbs } from "@/lib/siteRoutes";

interface SeoHeadProps {
  metadata?: PageMetadata;
  schema?: "organization" | "website" | "breadcrumb" | "custom";
  customSchema?: Record<string, any>;
  breadcrumbs?: Array<{ name: string; url: string }>;
}

export function SeoHead({ metadata, schema, customSchema, breadcrumbs }: SeoHeadProps) {
  const currentLocation = useLocation();

  useEffect(() => {
    // Use provided metadata or get from route config
    const pageMetadata = metadata || getRouteMetadata(currentLocation.pathname);

    if (pageMetadata) {
      // Update page title and meta tags
      setPageMetadata(pageMetadata);

      // Update canonical URL
      // Resolve the route against the deploy's base path; origin + pathname alone
      // drops the sub-path and publishes the wrong canonical on the Pages host.
      const canonicalUrl = new URL(
        currentLocation.pathname.replace(/^\//, ""),
        new URL(import.meta.env.BASE_URL || "/", window.location.origin),
      ).href;
      updateCanonicalUrl(canonicalUrl);
    }

    // Inject schema markup based on route
    let schemaToInject: Record<string, any> | null = null;

    if (customSchema) {
      schemaToInject = customSchema;
    } else if (schema) {
      const generatedBreadcrumbs = breadcrumbs || generateBreadcrumbs(currentLocation.pathname);

      switch (schema) {
        case "organization":
          schemaToInject = generateOrganizationSchema();
          break;
        case "website":
          schemaToInject = generateWebsiteSchema();
          break;
        case "breadcrumb":
          if (generatedBreadcrumbs.length > 1) {
            schemaToInject = generateBreadcrumbSchema(generatedBreadcrumbs);
          }
          break;
      }
    } else {
      // Default: add breadcrumb schema on all pages
      const generatedBreadcrumbs = breadcrumbs || generateBreadcrumbs(currentLocation.pathname);
      if (generatedBreadcrumbs.length > 1) {
        schemaToInject = generateBreadcrumbSchema(generatedBreadcrumbs);
      }
    }

    // Inject the schema if available
    let cleanup: (() => void) | null = null;
    if (schemaToInject) {
      cleanup = injectJsonLdSchema(schemaToInject);
    }

    // Cleanup function
    return () => {
      if (cleanup) {
        cleanup();
      }
    };
  }, [currentLocation.pathname, metadata, schema, customSchema, breadcrumbs]);

  // This component doesn't render anything
  return null;
}

/**
 * Hook to set SEO metadata for a page
 */
export function useSeoHead(metadata: PageMetadata, schema?: "organization" | "website" | "breadcrumb") {
  return <SeoHead metadata={metadata} schema={schema} />;
}

/**
 * Preset SeoHead configurations for common page types
 */

export function SeoHeadHomepage() {
  return <SeoHead schema="organization" />;
}

export function SeoHeadWebsite() {
  return <SeoHead schema="website" />;
}

export function SeoHeadDefault() {
  return <SeoHead schema="breadcrumb" />;
}
