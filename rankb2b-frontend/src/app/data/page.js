'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { fetchDataCompanies, fetchDataFacets, fetchDataCompany } from '@/services/publicDataApi';
import {
  Search,
  MapPin,
  Users,
  Calendar,
  Building2,
  RotateCcw,
  ChevronDown,
  SlidersHorizontal,
  CheckCircle2,
  Phone,
  ExternalLink,
  Globe,
  Wrench,
  Cpu,
  FileText,
} from 'lucide-react';
import ExpandableTagList from '@/Componenets/Data/ExpandableTagList';

const EMPTY = { q: '', industry: '', country: '', city: '', employeesMin: '', employeesMax: '', foundedFrom: '', foundedTo: '' };

const inputBase = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#E11D2E] focus:border-transparent transition-all';

const Field = ({ label, icon: Icon, children }) => (
  <label className="block">
    <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-gray-500 mb-2">
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {label}
    </span>
    {children}
  </label>
);

const TopFilterSelect = ({ icon: Icon, value, onChange, options, placeholder }) => (
  <div className="relative w-full">
    <div className="flex items-center border border-gray-200 rounded-lg px-3 py-2.5 bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer">
      {Icon && <Icon className="h-4 w-4 text-gray-500 mr-2 shrink-0" />}
      <select
        className="appearance-none bg-transparent text-sm font-semibold text-gray-700 pr-6 focus:outline-none cursor-pointer w-full truncate"
        value={value}
        onChange={onChange}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.slug} value={o.slug}>{o.label || o.slug}</option>
        ))}
      </select>
      <ChevronDown className="h-4 w-4 text-gray-400 absolute right-3 pointer-events-none" />
    </div>
  </div>
);

export default function DataExplorer({ initialIndustry = '', initialData = null }) {
  const start = { ...EMPTY, industry: initialIndustry };
  const [filters, setFilters] = useState(start);
  const [applied, setApplied] = useState(start);
  const [facets, setFacets] = useState(
    initialData?.facets
      ? {
          industries: initialData.facets.industries || [],
          countries: initialData.facets.countries || [],
          cities: initialData.facets.cities || [],
        }
      : { industries: [], countries: [], cities: [] }
  );
  const [companies, setCompanies] = useState(initialData?.companies || []);
  const [cursor, setCursor] = useState(initialData?.nextCursor ?? null);
  const [total, setTotal] = useState(initialData?.total ?? null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState('');
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const requestId = useRef(0);
  const loadingRef = useRef(!initialData);
  const skipInitial = useRef(Boolean(initialData));

  useEffect(() => {
    if (initialData?.facets && !filters.country) return;
    fetchDataFacets(filters.country).then((f) =>
      f &&
      setFacets({
        industries: f.industries || [],
        countries: f.countries || [],
        cities: f.cities || [],
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.country]);

  const enrichCompaniesWithDetails = async (baseCompanies) => {
    const enriched = await Promise.all(
      baseCompanies.map(async (c) => {
        if (c.services?.length > 0 || c.technologies?.length > 0) return c; 
        
        const full = await fetchDataCompany(c.industrySlug, c.citySlug, c.slug);
        if (full?.company) {
          return {
            ...c,
            services: full.company.services || [],
            technologies: full.company.technologies || []
          };
        }
        return c;
      })
    );
    return enriched;
  };

  const load = useCallback(async (params, after) => {
    if (after && loadingRef.current) return;
    const id = ++requestId.current;
    loadingRef.current = true;
    if (!after) setCursor(null);
    setLoading(true);
    setError('');

    const res = await fetchDataCompanies({ ...params, after });
    if (id !== requestId.current) return;

    if (!res?.ok) {
      setError('Could not load data. Please try again.');
    } else {
      const enrichedCompanies = await enrichCompaniesWithDetails(res.companies);
      if (id !== requestId.current) return;

      setCompanies((prev) => (after ? [...prev, ...enrichedCompanies] : enrichedCompanies));
      setCursor(res.nextCursor);
      if (!after) setTotal(res.total ?? null);
    }
    loadingRef.current = false;
    setLoading(false);
  }, []);

  useEffect(() => {
    if (skipInitial.current) {
      skipInitial.current = false;
      return;
    }
    load(applied, undefined);
  }, [applied, load]);

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value, ...(k === 'country' ? { city: '' } : {}) }));

  const submit = (e) => {
    if (e) e.preventDefault();
    setApplied(filters);
    setShowMobileFilters(false);
  };

  const reset = () => {
    setFilters(EMPTY);
    setApplied(EMPTY);
  };

  const activeIndustry = (facets.industries || []).find((i) => i.slug === applied.industry);

  const FilterSidebar = () => (
    <form onSubmit={submit} className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-gray-100">
        <h2 className="font-bold text-lg text-[#0F1B3D] flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 text-gray-400" /> Filters
        </h2>
        <button type="button" onClick={reset} className="text-xs font-semibold text-gray-500 hover:text-[#E11D2E] flex items-center gap-1">
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>

      <Field label="Industry" icon={Building2}>
        <select className={inputBase} value={filters.industry} onChange={set('industry')}>
          <option value="">All industries</option>
          {facets.industries.map((i) => (
            <option key={i.slug} value={i.slug}>{i.label || i.slug} ({i.count.toLocaleString()})</option>
          ))}
        </select>
      </Field>

      <Field label="Country" icon={MapPin}>
        <select className={inputBase} value={filters.country} onChange={set('country')}>
          <option value="">All countries</option>
          {facets.countries.map((c) => (
            <option key={c.slug} value={c.slug}>{c.label} ({c.count.toLocaleString()})</option>
          ))}
        </select>
      </Field>

      <Field label="City" icon={MapPin}>
        <select className={inputBase} value={filters.city} onChange={set('city')} disabled={!filters.country}>
          <option value="">{filters.country ? 'All cities' : 'Select a country first'}</option>
          {facets.cities.map((c) => (
            <option key={c.slug} value={c.slug}>{c.label || c.slug} ({c.count.toLocaleString()})</option>
          ))}
        </select>
      </Field>

      <Field label="Employees" icon={Users}>
        <div className="grid grid-cols-2 gap-2">
          <input className={inputBase} type="number" min="0" placeholder="Min" value={filters.employeesMin} onChange={set('employeesMin')} />
          <input className={inputBase} type="number" min="0" placeholder="Max" value={filters.employeesMax} onChange={set('employeesMax')} />
        </div>
      </Field>

      <Field label="Founded Year" icon={Calendar}>
        <div className="grid grid-cols-2 gap-2">
          <input className={inputBase} type="number" placeholder="From" value={filters.foundedFrom} onChange={set('foundedFrom')} />
          <input className={inputBase} type="number" placeholder="To" value={filters.foundedTo} onChange={set('foundedTo')} />
        </div>
      </Field>

      <button type="submit" className="w-full bg-[#E11D2E] hover:bg-red-700 text-white px-4 py-3 rounded-xl font-bold transition-colors shadow-md">
        Apply Filters
      </button>
    </form>
  );

  return (
    <div className="bg-[#f8f9fa] min-h-screen pb-20 font-sans">
      
      <div className="pt-8">

        {/* Title Area */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold text-[#0F1B3D] tracking-tight">
              {activeIndustry ? `${activeIndustry.label} Companies` : 'All Companies'}
            </h1>
            <span className="text-sm font-bold text-[#E11D2E] bg-red-50 px-3 py-1 rounded-full">
              {total ? total.toLocaleString() : '1,000+'} Total
            </span>
          </div>
        </div>

        {/* Sticky Filter & Search Card */}
        <div className="sticky top-[81px] z-40 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
          <div className="bg-white/95 backdrop-blur-md rounded-bl-2xl rounded-br-2xl  shadow-md border border-gray-200 p-4">
            <form onSubmit={submit} className="flex flex-col gap-3">
              
              <div className="relative w-full">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  className="w-full rounded-lg pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#E11D2E] focus:bg-white transition-all"
                  placeholder="Search by company name..."
                  value={filters.q}
                  onChange={set('q')}
                  onKeyDown={(e) => e.key === 'Enter' && submit(e)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                <div className="lg:col-span-1">
                  <TopFilterSelect icon={Building2} value={filters.industry} onChange={set('industry')} options={facets.industries} placeholder="Industry" />
                </div>
                <div className="lg:col-span-1">
                  <TopFilterSelect icon={MapPin} value={filters.country} onChange={set('country')} options={facets.countries} placeholder="Country" />
                </div>
                <div className="lg:col-span-1">
                  <TopFilterSelect icon={Users} value={filters.employeesMin} onChange={set('employeesMin')} options={[{ slug: '1-10', label: '1-10' }, { slug: '11-50', label: '11-50' }, { slug: '51-200', label: '51-200' }]} placeholder="Employees" />
                </div>
                <div className="lg:col-span-1">
                  <TopFilterSelect icon={Calendar} value={filters.foundedFrom} onChange={set('foundedFrom')} options={[{ slug: '2020', label: '2020+' }, { slug: '2010', label: '2010+' }, { slug: '2000', label: '2000+' }]} placeholder="Founded" />
                </div>

                <div className="lg:col-span-1">
                  <button type="submit" className="w-full bg-[#E11D2E] hover:bg-red-700 text-white px-4 py-2.5 rounded-lg text-sm font-bold transition-colors shadow-sm">
                    Apply Filters
                  </button>
                </div>

                <div className="lg:col-span-1 flex items-center gap-2">
                  <button type="button" onClick={() => setShowMobileFilters(true)} className="lg:hidden flex-1 flex items-center justify-center gap-2 text-sm font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 px-4 py-2.5 rounded-lg transition-colors">
                    <SlidersHorizontal className="h-4 w-4" /> More
                  </button>

                  {(applied.industry || applied.country || applied.q || applied.employeesMin || applied.foundedFrom) && (
                    <button type="button" onClick={reset} className="flex-1 lg:flex-none flex items-center justify-center gap-1 text-sm font-bold text-gray-500 hover:text-[#E11D2E] bg-gray-50 px-3 py-2.5 rounded-lg border border-gray-200 transition-colors">
                      <RotateCcw className="h-4 w-4" /> Clear
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

          {showMobileFilters && (
            <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
              <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowMobileFilters(false)} />
              <div className="relative w-full max-w-xs bg-white h-full overflow-y-auto p-4 animate-slide-in-right">
                <button onClick={() => setShowMobileFilters(false)} className="mb-4 text-gray-500 font-bold flex items-center gap-2 hover:text-black">
                  Close
                </button>
                <FilterSidebar />
              </div>
            </div>
          )}

          <main>
            {error && <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-xl border border-red-100 font-medium">{error}</div>}

            <div className="space-y-6">
              {companies.map((c) => {
                const employeeCount = c.employees ? c.employees.toLocaleString() : null;
                const locationStr = [c.city, c.country].filter(Boolean).join(', ') || null;
                const fullAddress = [c.street, c.city, c.state, c.postalCode, c.country].filter(Boolean).join(', ');

                return (
                  <div
                    key={c._id}
                    className="bg-white border border-gray-200 rounded-2xl hover:shadow-xl transition-all duration-300 group overflow-hidden"
                  >
                    {/* NOT A LINK ANYMORE - Prevents tag clicks from redirecting */}
                    <div className="block p-6 sm:p-8">
                      <div className="flex flex-col lg:flex-row gap-8">
                        
                        {/* Left Column: Logo, Core Data, Website */}
                        <div className="lg:w-[30%] shrink-0">
                          <div className="flex items-start gap-4">
                            {c.logo ? (
                              <div className="w-16 h-16 rounded-xl bg-white border border-gray-100 p-2 flex items-center justify-center shadow-sm shrink-0">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={c.logo} alt={`${c.name} logo`} className="max-w-full max-h-full object-contain" />
                              </div>
                            ) : (
                              <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-[#0F1B3D] to-[#1d2f63] flex items-center justify-center text-2xl font-extrabold text-white shrink-0 shadow-sm">
                                {c.name?.[0]?.toUpperCase()}
                              </div>
                            )}

                            <div>
                              {/* Name is now a Link */}
                              <Link href={`/data/${c.industrySlug}/${c.citySlug}/${c.slug}`}>
                                <h2 className="text-xl font-bold text-[#0F1B3D] leading-tight hover:text-[#E11D2E] transition-colors flex items-center gap-1.5">
                                  {c.name}
                                  <CheckCircle2 className="h-4 w-4 text-[#E11D2E] shrink-0" title="Verified" />
                                </h2>
                              </Link>
                              {c.industry && (
                                <span className="inline-block mt-2 text-xs font-semibold bg-gray-50 text-gray-600 border border-gray-200 rounded-md px-2 py-0.5">
                                  {c.industry}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="mt-6 space-y-3">
                            {employeeCount && (
                              <div className="flex items-center gap-2 text-sm text-gray-600">
                                <Users className="h-4 w-4 text-gray-400" />
                                <span>{employeeCount} employees</span>
                              </div>
                            )}
                            {locationStr && (
                              <div className="flex items-center gap-2 text-sm text-gray-600">
                                <MapPin className="h-4 w-4 text-gray-400" />
                                <span className="truncate">{locationStr}</span>
                              </div>
                            )}
                            {/* Moved Full Address to Left Column */}
                            {fullAddress && (
                              <div className="flex items-start gap-2 text-sm text-gray-600">
                                <Building2 className="h-4 w-4 text-gray-400 shrink-0 mt-0.5" />
                                <span className="leading-snug">{fullAddress}</span>
                              </div>
                            )}
                            {c.foundedYear && (
                              <div className="flex items-center gap-2 text-sm text-gray-600">
                                <Calendar className="h-4 w-4 text-gray-400" />
                                <span>Founded in {c.foundedYear}</span>
                              </div>
                            )}
                            {c.phone && (
                              <div className="flex items-center gap-2 text-sm text-gray-600">
                                <Phone className="h-4 w-4 text-gray-400" />
                                <a href={`tel:${c.phone}`} className="hover:text-[#E11D2E]">{c.phone}</a>
                              </div>
                            )}
                            {c.website && (
                              <div className="flex items-center gap-2 text-sm text-gray-600">
                                <Globe className="h-4 w-4 text-gray-400" />
                                <a href={c.website} target="_blank" rel="noopener noreferrer nofollow" className="hover:text-[#E11D2E] truncate max-w-[200px]">
                                  {c.website.replace(/^https?:\/\//, '')}
                                </a>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right Column: Description + Services + Tech */}
                        <div className="lg:w-[70%] lg:border-l lg:border-gray-100 lg:pl-8 mt-4 lg:mt-0 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start gap-2 text-sm text-gray-600 leading-relaxed">
                              <FileText className="h-4 w-4 text-gray-400 shrink-0 mt-0.5" />
                              {/* Reduced description to 3 lines */}
                              <p className="line-clamp-3">
                                {c.description || `${c.name} is a company${c.industry ? ` in ${c.industry}` : ''}${locationStr ? ` based in ${locationStr}` : ''}.`}
                              </p>
                            </div>

                            <div className="mt-5 space-y-4">
                              {Array.isArray(c.services) && c.services.length > 0 && (
                                <div>
                                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-1.5">
                                    <Wrench className="h-3.5 w-3.5" /> Services Provided
                                  </p>
                                  <ExpandableTagList items={c.services} initialCount={3} variant="red" />
                                </div>
                              )}

                              {Array.isArray(c.technologies) && c.technologies.length > 0 && (
                                <div>
                                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-1.5">
                                    <Cpu className="h-3.5 w-3.5" /> Technologies Used
                                  </p>
                                  <ExpandableTagList items={c.technologies} initialCount={3} variant="gray" />
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Card Footer Actions */}
                    <div className="bg-gray-50 border-t border-gray-100 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="text-sm text-gray-500 flex items-center gap-1.5 w-full sm:w-auto font-medium">
                        <CheckCircle2 className="h-4 w-4 text-green-500" /> Verified Profile
                      </div>
                      <div className="flex items-center gap-3 w-full sm:w-auto">
                        <Link 
                          href={`/data/${c.industrySlug}/${c.citySlug}/${c.slug}`}
                          className="flex-1 sm:flex-none border border-gray-300 bg-white hover:bg-gray-50 text-[#0F1B3D] font-bold px-6 py-2.5 rounded-lg text-sm transition-colors text-center"
                        >
                          View Profile
                        </Link>
                        {c.website && (
                          <a
                            href={c.website}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-[#E11D2E] hover:bg-red-700 text-white font-bold px-6 py-2.5 rounded-lg text-sm transition-colors text-center shadow-sm"
                          >
                            Visit Website <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Empty / Loading States */}
            {!loading && !companies.length && !error && (
              <div className="text-center py-24 bg-white rounded-2xl border border-gray-200 shadow-sm mt-6">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-50 mb-4">
                  <Building2 className="h-8 w-8 text-gray-400" />
                </div>
                <h3 className="text-xl font-bold text-[#0F1B3D]">No companies found</h3>
                <p className="text-gray-500 mt-2">Try adjusting your filters or search terms.</p>
                <button onClick={reset} className="mt-6 text-[#E11D2E] font-bold hover:underline">
                  Clear all filters
                </button>
              </div>
            )}

            {loading && (
              <div className="flex justify-center py-20">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#E11D2E]"></div>
              </div>
            )}

            {/* Load More */}
            {cursor && !loading && (
              <div className="mt-10 text-center">
                <button
                  onClick={() => load(applied, cursor)}
                  className="bg-white border-2 border-[#0F1B3D] text-[#0F1B3D] hover:bg-[#0F1B3D] hover:text-white px-10 py-3.5 rounded-xl font-bold transition-all shadow-sm"
                >
                  Load More Companies
                </button>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}