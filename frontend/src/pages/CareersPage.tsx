import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  SlidersHorizontal,
  Briefcase,
  TrendingUp,
  BarChart3,
  Database,
  Palette,
  Shield,
  Laptop,
  ArrowRight,
  Users,
  Star,
  Clock,
  LayoutGrid,
  Bot,
  LineChart,
  Code,
  Settings,
  Cpu,
  Box,
  Cloud,
  Layers,
  Smartphone,
  Activity,
  Sparkles,
  CheckSquare,
  Share2,
  X,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { getCareers, getCareerCategories, CareerDto } from '../api/careerApi';
import {
  CareerHeroData,
  DEFAULT_CAREER_HERO_DATA,
  getCareerHeroData,
  subscribeToCareerHeroUpdates,
} from '../api/careerHeroApi';
import { JobRoleCourseCard } from '../components/JobRoleCourseCard';
import { Breadcrumb } from '../components/Breadcrumb';
import { ScrollReveal, ParallaxLayer } from '../components/ScrollReveal';

interface CareersPageProps {
  onNavigate: (path: string, param?: string) => void;
}

function getRoleIcon(iconName?: string) {
  const props = { className: "w-5 h-5 text-gray-800" };
  switch (iconName) {
    case 'BarChart3': return <BarChart3 {...props} />;
    case 'Database': return <Database {...props} />;
    case 'TrendingUp': return <TrendingUp {...props} />;
    case 'Bot': return <Bot {...props} />;
    case 'LineChart': return <LineChart {...props} />;
    case 'Code': return <Code {...props} />;
    case 'Settings': return <Settings {...props} />;
    case 'Cpu': return <Cpu {...props} />;
    case 'Box': return <Box {...props} />;
    case 'Palette': return <Palette {...props} />;
    case 'Shield': return <Shield {...props} />;
    case 'Briefcase': return <Briefcase {...props} />;
    case 'Cloud': return <Cloud {...props} />;
    case 'Layers': return <Layers {...props} />;
    case 'Smartphone': return <Smartphone {...props} />;
    case 'Activity': return <Activity {...props} />;
    case 'Sparkles': return <Sparkles {...props} />;
    case 'CheckSquare': return <CheckSquare {...props} />;
    case 'Share2': return <Share2 {...props} />;
    default: return <Briefcase {...props} />;
  }
}

export function CareersPage({ onNavigate }: CareersPageProps) {
  const [careers, setCareers] = useState<CareerDto[]>([]);
  const [featuredCareers, setFeaturedCareers] = useState<CareerDto[]>([]);
  const [categories, setCategories] = useState<string[]>(['All']);
  const [totalElements, setTotalElements] = useState<number>(0);

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedLevel, setSelectedLevel] = useState<string>('All');
  const [searchInput, setSearchInput] = useState<string>('');
  const [activeSearch, setActiveSearch] = useState<string>('');
  const [showFilters, setShowFilters] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const levels = ['All', 'Beginner', 'Intermediate', 'Advanced'];

  const [heroData, setHeroData] = useState<CareerHeroData>(DEFAULT_CAREER_HERO_DATA);

  // Load editable hero section content & subscribe to live updates from admin edits
  useEffect(() => {
    getCareerHeroData().then((data) => {
      if (data) setHeroData(data);
    });
    const unsubscribe = subscribeToCareerHeroUpdates((data) => {
      if (data) setHeroData(data);
    });
    return unsubscribe;
  }, []);

  // Load distinct categories from backend
  useEffect(() => {
    getCareerCategories()
      .then((cats) => {
        if (cats && cats.length > 0) {
          setCategories(['All', ...cats]);
        }
      })
      .catch((err) => {
        console.warn('Could not load dynamic categories, fallback to defaults', err);
        setCategories([
          'All',
          'Data & Analytics',
          'Software Engineering',
          'Design & Product',
          'Security & Infrastructure',
          'Growth & Marketing',
          'Management & Operations'
        ]);
      });
  }, []);

  // Fetch careers from backend API
  const fetchCareersData = useCallback(async (searchQuery: string, cat: string, lvl: string) => {
    try {
      setLoading(true);
      setError(null);

      const params: any = {
        size: 50, // Retrieve full catalog for smooth browsing
        sortBy: 'displayOrder',
        sortDir: 'asc'
      };

      if (searchQuery && searchQuery.trim()) {
        params.search = searchQuery.trim();
      }
      if (cat !== 'All') {
        params.category = cat;
      }
      if (lvl !== 'All') {
        params.level = lvl;
      }

      const response = await getCareers(params);
      setCareers(response.content || []);
      setTotalElements(response.totalElements || 0);

      // Derive or fetch top featured roles
      const featured = (response.content || []).filter(c => c.featured || c.popular).slice(0, 3);
      setFeaturedCareers(featured);
    } catch (err: any) {
      console.error('Failed to load careers from backend:', err);
      setError('Unable to load careers. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced search input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setActiveSearch(searchInput);
      fetchCareersData(searchInput, selectedCategory, selectedLevel);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, selectedCategory, selectedLevel, fetchCareersData]);

  // Real-time synchronization when admin updates or deletes career paths
  useEffect(() => {
    const handleSync = () => {
      fetchCareersData(searchInput, selectedCategory, selectedLevel);
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'ingage_curriculum_sync' || e.key === 'ingage_course_sync') {
        fetchCareersData(searchInput, selectedCategory, selectedLevel);
      }
    };

    window.addEventListener('ingage_career_sync', handleSync);
    window.addEventListener('ingage_curriculum_sync', handleSync);
    window.addEventListener('ingage_course_published', handleSync);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('ingage_career_sync', handleSync);
      window.removeEventListener('ingage_curriculum_sync', handleSync);
      window.removeEventListener('ingage_course_published', handleSync);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [searchInput, selectedCategory, selectedLevel, fetchCareersData]);

  const handleResetFilters = () => {
    setSelectedCategory('All');
    setSelectedLevel('All');
    setSearchInput('');
    setActiveSearch('');
  };

  const renderRoleCard = (role: CareerDto, idx: number) => (
    <ScrollReveal
      key={role.id}
      variant="scale-up"
      staggerIndex={idx % 3}
      staggerStep={90}
      duration={700}
      className="flex"
    >
      <div className="w-full">
        <JobRoleCourseCard
          course={role}
          isAdmin={false}
          onNavigate={(slug) => onNavigate(`/roles/${slug}`, slug)}
        />
      </div>
    </ScrollReveal>
  );

  return (
    <div className="w-full bg-[#f8fafc] pb-8">
      {/* Google Cloud Console Breadcrumb Bar */}
      <Breadcrumb
        items={[
          { label: 'Domains', isActive: true }
        ]}
        onNavigate={onNavigate}
      />

      {/* Hero Banner with Dynamic Background Color & Subtle Parallax */}
      <section
        style={{ backgroundColor: heroData.bgColor || '#8DB600' }}
        className="relative overflow-hidden text-white pt-10 pb-16 w-full transition-colors duration-300"
      >
        <ParallaxLayer speed={-0.12} className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-24 left-12 w-72 h-72 rounded-full bg-black/10 blur-3xl" />
        </ParallaxLayer>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <ScrollReveal variant="blur-clear" duration={750}>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight">
              {heroData.title || 'Explore Career Paths'}
            </h1>
          </ScrollReveal>
          <ScrollReveal variant="fade-up" delay={100} duration={700}>
            <p className="mt-2.5 text-white/90 text-sm sm:text-base max-w-3xl leading-relaxed">
              {heroData.subtitle ||
                'Discover in-demand careers with structured learning paths designed to take you from beginner to job-ready professional.'}
            </p>
          </ScrollReveal>

          {/* 3 Frosted Stat Cards */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            <ScrollReveal variant="scale-up" staggerIndex={0} staggerStep={100} duration={700}>
              <div className="bg-white/15 backdrop-blur-xs border border-white/25 rounded-2xl p-4 sm:p-5 flex items-center gap-4 text-white">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-black tracking-tight">
                    {heroData.stat1Value || '50,000+'}
                  </div>
                  <div className="text-xs sm:text-sm text-white/90 font-medium">
                    {heroData.stat1Label || 'Active Learners'}
                  </div>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal variant="scale-up" staggerIndex={1} staggerStep={100} duration={700}>
              <div className="bg-white/15 backdrop-blur-xs border border-white/25 rounded-2xl p-4 sm:p-5 flex items-center gap-4 text-white">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Briefcase className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-black tracking-tight">
                    {heroData.stat2Value || '180,000+'}
                  </div>
                  <div className="text-xs sm:text-sm text-white/90 font-medium">
                    {heroData.stat2Label || 'Job Openings'}
                  </div>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal variant="scale-up" staggerIndex={2} staggerStep={100} duration={700}>
              <div className="bg-white/15 backdrop-blur-xs border border-white/25 rounded-2xl p-4 sm:p-5 flex items-center gap-4 text-white">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Star className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-black tracking-tight">
                    {heroData.stat3Value || '4.8/5'}
                  </div>
                  <div className="text-xs sm:text-sm text-white/90 font-medium">
                    {heroData.stat3Label || 'Average Rating'}
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Search & Filter Bar Container (Floating over hero) */}
      <ScrollReveal variant="fade-up" delay={120} duration={700} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-7 relative z-20">
        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-lg p-3 sm:p-4">
          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="careers-search-input"
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by career, skill, or keyword..."
                className="w-full pl-10 sm:pl-11 pr-4 py-2.5 text-sm sm:text-base border border-gray-200 rounded-xl focus:outline-none focus:border-[#8DB600] focus:ring-2 focus:ring-[#8DB600]/20 transition-all placeholder:text-gray-400"
              />
              {searchInput && (
                <button
                  onClick={() => setSearchInput('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Filters Button */}
            <button
              id="careers-filter-btn"
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer shrink-0 ${
                showFilters || selectedCategory !== 'All' || selectedLevel !== 'All'
                  ? 'bg-[#8DB600]/10 border-[#8DB600] text-[#7a9f00]'
                  : 'border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
              {(selectedCategory !== 'All' || selectedLevel !== 'All') && (
                <span className="w-2 h-2 rounded-full bg-[#8DB600]" />
              )}
            </button>
          </div>

          {/* Expandable Filter Drawer */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-gray-100 space-y-4 animate-in fade-in slide-in-from-top-2 duration-150">
              {/* Level Filter */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-gray-600 uppercase tracking-wider min-w-[70px]">Level:</span>
                <div className="flex flex-wrap gap-1.5">
                  {levels.map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => setSelectedLevel(lvl)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        selectedLevel === lvl
                          ? 'bg-[#8DB600] hover:bg-[#7a9f00] text-white shadow-xs'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category Filter */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-gray-600 uppercase tracking-wider min-w-[70px]">Domain:</span>
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                        selectedCategory === cat
                          ? 'bg-gray-900 text-white font-semibold'
                          : 'bg-white border border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reset Filters */}
              {(selectedCategory !== 'All' || selectedLevel !== 'All' || searchInput) && (
                <div className="pt-2 flex justify-end">
                  <button
                    onClick={handleResetFilters}
                    className="text-xs text-red-600 hover:text-red-700 font-semibold cursor-pointer"
                  >
                    Reset all filters
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </ScrollReveal>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        {/* Results Counter */}
        <div className="mb-6 flex items-center justify-between text-sm text-gray-500 font-medium">
          <span>
            {loading ? 'Searching career paths...' : `Showing ${careers.length} of ${totalElements} career paths`}
          </span>
          {(selectedCategory !== 'All' || selectedLevel !== 'All' || activeSearch) && (
            <span className="text-xs text-[#7a9f00] bg-[#8DB600]/10 px-2.5 py-1 rounded-md font-semibold">
              Filtered
            </span>
          )}
        </div>

        {/* Loading State Skeleton */}
        {loading && (
          <div>
            <div className="flex items-center justify-center gap-2 text-gray-500 mb-8 py-4">
              <RefreshCw className="w-5 h-5 animate-spin text-[#8DB600]" />
              <span className="text-sm font-medium">Loading career catalog from server...</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="bg-white rounded-2xl border border-gray-200 p-5 animate-pulse flex flex-col h-96">
                  <div className="w-full h-48 bg-gray-200 rounded-xl mb-4" />
                  <div className="h-5 bg-gray-200 rounded-md w-3/4 mb-3" />
                  <div className="h-4 bg-gray-100 rounded-md w-full mb-2" />
                  <div className="h-4 bg-gray-100 rounded-md w-2/3 mb-6" />
                  <div className="mt-auto pt-4 border-t border-gray-100 flex justify-between items-center">
                    <div className="h-4 bg-gray-200 rounded-md w-1/3" />
                    <div className="h-7 w-7 bg-gray-200 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error State with Retry Button */}
        {!loading && error && (
          <div className="bg-white rounded-2xl border border-red-200 p-12 text-center max-w-md mx-auto my-8">
            <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-gray-900">Unable to load careers.</h3>
            <p className="text-xs sm:text-sm text-gray-500 mt-1 mb-4">
              Please try again.
            </p>
            <button
              onClick={() => fetchCareersData(activeSearch, selectedCategory, selectedLevel)}
              className="px-5 py-2.5 bg-[#8DB600] hover:bg-[#7a9f00] text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && careers.length === 0 && (
          <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center max-w-md mx-auto my-8">
            <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto text-gray-400 mb-4">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-gray-900">
              {activeSearch ? `No careers match your search "${activeSearch}".` : 'No careers found.'}
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 mt-1 mb-4">
              Try adjusting your search query or reset your filters.
            </p>
            <button
              onClick={handleResetFilters}
              className="px-4 py-2 bg-[#8DB600] text-white rounded-xl text-xs font-semibold hover:bg-[#7a9f00] transition-colors cursor-pointer"
            >
              Clear all filters
            </button>
          </div>
        )}

        {/* Content: Featured & All Career Paths */}
        {!loading && !error && careers.length > 0 && (
          <>
            {/* Section 1: Featured Career Paths (Shown when no search/filters active) */}
            {selectedCategory === 'All' && selectedLevel === 'All' && !activeSearch && featuredCareers.length > 0 && (
              <section className="mb-12">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2 mb-6">
                  <span>✨</span>
                  <span>Featured Career Paths</span>
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                  {featuredCareers.map((role, idx) => renderRoleCard(role, idx))}
                </div>
              </section>
            )}

            {/* Section 2: All Career Paths */}
            <section>
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-6">
                All Career Paths
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {careers.map((role, idx) => renderRoleCard(role, idx))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
