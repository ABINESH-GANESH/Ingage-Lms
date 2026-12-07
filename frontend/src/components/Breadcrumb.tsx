import React from 'react';
import { Home, ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  path?: string;
  onClick?: () => void;
  isActive?: boolean;
  title?: string;
}

export interface BreadcrumbProps {
  /**
   * Explicit array of breadcrumb items (if provided, overrides semantic props)
   */
  items?: BreadcrumbItem[];

  /**
   * Domain information (e.g. "Full Stack Development" or { label: "Full Stack Development", path: "/roles/full-stack-developer" })
   */
  domain?: string | { label: string; path?: string; slug?: string };

  /**
   * Course information (e.g. "Java Full Stack Development" or { label: "Java Full Stack Course", path: "/curriculum/java" })
   */
  course?: string | { label: string; path?: string; slug?: string; id?: string | number };

  /**
   * Module / Phase information (e.g. "Java Fundamentals" or "Phase 1: Foundations")
   */
  module?: string | { label: string; path?: string; id?: string | number };

  /**
   * Lesson information (e.g. "Variables and Data Types")
   */
  lesson?: string | { label: string; path?: string; id?: string | number };

  /**
   * Single-page navigation callback
   */
  onNavigate?: (path: string, param?: string) => void;

  /**
   * Home path (defaults to '/')
   */
  homePath?: string;

  /**
   * Optional right-side content or action buttons (matching Google Cloud Console UI)
   */
  rightContent?: React.ReactNode;

  /**
   * Additional container CSS classes
   */
  className?: string;

  /**
   * Custom label for Domains directory (defaults to 'Domains')
   */
  domainsLabel?: string;

  /**
   * Custom path for Domains directory (defaults to '/careers')
   */
  domainsPath?: string;
}

export function Breadcrumb({
  items,
  domain,
  course,
  module,
  lesson,
  onNavigate,
  homePath = '/',
  rightContent,
  className = '',
  domainsLabel = 'Domains',
  domainsPath = '/careers',
}: BreadcrumbProps) {
  const handleItemClick = (item: BreadcrumbItem, e: React.MouseEvent) => {
    e.preventDefault();
    if (item.isActive) return;
    if (item.onClick) {
      item.onClick();
      return;
    }
    if (item.path && onNavigate) {
      onNavigate(item.path);
    }
  };

  // Build breadcrumb segments dynamically if semantic props are provided
  const resolvedItems: BreadcrumbItem[] = React.useMemo(() => {
    if (items && items.length > 0) {
      return items;
    }

    const built: BreadcrumbItem[] = [];

    // Helper to format string
    const getLabel = (val: any): string => {
      if (!val) return '';
      if (typeof val === 'string') return val;
      return val.label || val.name || val.title || '';
    };

    const getPath = (val: any, defaultPath?: string): string | undefined => {
      if (!val) return defaultPath;
      if (typeof val === 'string') return defaultPath;
      return val.path || (val.slug ? `/roles/${val.slug}` : defaultPath);
    };

    const domainLabel = getLabel(domain);
    const courseLabel = getLabel(course);
    const moduleLabel = getLabel(module);
    const lessonLabel = getLabel(lesson);

    // 1. Domains listing root
    if (domainLabel) {
      built.push({
        label: domainsLabel,
        path: domainsPath,
        isActive: false,
      });

      // 2. Specific Domain segment
      const domainPath = getPath(domain, typeof domain === 'object' && domain.slug ? `/roles/${domain.slug}` : domainsPath);
      const isDomainActive = !courseLabel;
      built.push({
        label: domainLabel,
        path: domainPath,
        isActive: isDomainActive,
      });
    }

    // 3. Course segment
    if (courseLabel) {
      const courseSlug = typeof course === 'object' ? (course.slug || String(course.id || '')) : '';
      const courseDefaultPath = courseSlug ? `/courses/${courseSlug}/learn` : undefined;
      const coursePath = getPath(course, courseDefaultPath);
      const isCourseActive = !moduleLabel && !lessonLabel;
      built.push({
        label: courseLabel,
        path: coursePath,
        isActive: isCourseActive,
      });
    }

    // 4. Module segment
    if (moduleLabel) {
      const modulePath = getPath(module);
      const isModuleActive = !lessonLabel;
      built.push({
        label: moduleLabel,
        path: modulePath,
        isActive: isModuleActive,
      });
    }

    // 5. Lesson segment
    if (lessonLabel) {
      built.push({
        label: lessonLabel,
        isActive: true,
      });
    }

    // If nothing provided, show fallback Home segment
    if (built.length === 0) {
      built.push({
        label: 'Home',
        isActive: true,
      });
    }

    return built;
  }, [items, domain, course, module, lesson, domainsLabel, domainsPath]);

  return (
    <nav
      aria-label="Breadcrumb"
      className={`w-full bg-[#f0f4f9] border-b border-[#e1e6eb] px-4 sm:px-6 lg:px-8 py-2.5 transition-colors select-none ${className}`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Left: Horizontal breadcrumb trail with Google Cloud Console aesthetic */}
        <div className="flex items-center min-w-0 overflow-x-auto whitespace-nowrap scrollbar-none py-0.5">
          <ol className="flex items-center gap-1.5 sm:gap-2 text-[13px] sm:text-sm font-sans">
            {/* Home Icon button */}
            <li className="flex items-center shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  if (onNavigate) onNavigate(homePath);
                }}
                className="text-slate-700 hover:text-blue-600 transition-colors p-1 -m-1 rounded-md hover:bg-slate-200/50 cursor-pointer flex items-center justify-center shrink-0"
                title="InGage LMS Home"
                aria-label="Home"
              >
                <Home className="w-4 h-4 fill-slate-700 text-slate-700 hover:fill-blue-600 hover:text-blue-600 transition-colors" />
              </button>
            </li>

            {/* Breadcrumb Segments */}
            {resolvedItems.map((item, idx) => {
              const isLast = idx === resolvedItems.length - 1;
              const isActive = item.isActive || isLast;

              return (
                <React.Fragment key={`${item.label}-${idx}`}>
                  {/* Chevron Separator */}
                  <li className="flex items-center shrink-0 text-slate-400 select-none" aria-hidden="true">
                    <ChevronRight className="w-3.5 h-3.5" />
                  </li>

                  {/* Segment Link or Text */}
                  <li
                    className="flex items-center min-w-0 shrink-0"
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {isActive || (!item.path && !item.onClick) ? (
                      <span
                        className="font-medium sm:font-semibold text-slate-900 truncate max-w-[160px] sm:max-w-[240px] md:max-w-xs lg:max-w-md"
                        title={item.title || item.label}
                      >
                        {item.label}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => handleItemClick(item, e)}
                        className="text-slate-700 hover:text-blue-600 font-normal sm:font-medium transition-colors cursor-pointer truncate max-w-[140px] sm:max-w-[200px] md:max-w-xs hover:underline decoration-blue-600/40 underline-offset-2"
                        title={item.title || item.label}
                      >
                        {item.label}
                      </button>
                    )}
                  </li>
                </React.Fragment>
              );
            })}
          </ol>
        </div>

        {/* Right side contextual content (actions, buttons, progress) */}
        {rightContent && (
          <div className="shrink-0 flex items-center gap-3">
            {rightContent}
          </div>
        )}
      </div>
    </nav>
  );
}

export default Breadcrumb;
