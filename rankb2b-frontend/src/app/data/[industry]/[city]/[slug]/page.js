import Link from 'next/link';
import { notFound } from 'next/navigation';
import { fetchDataCompany } from '@/services/publicDataApi';
import {
  MapPin,
  Users,
  ChevronRight,
  Star,
  CheckCircle2,
  Calendar,
  Building2,
  Wrench,
  Cpu,
  Globe,
  Phone,
  ShieldCheck,
  Hash,
  ExternalLink,
} from 'lucide-react';
import ExpandableTagList from '@/Componenets/Data/ExpandableTagList';

const SITE = 'https://rankb2b.com';

const location = (c) => [c.city, c.state, c.country].filter(Boolean).join(', ');
const toArray = (v) => (Array.isArray(v) ? v : []);
const fullAddress = (c) =>
  [c.street, c.city, c.state, c.postalCode, c.country].filter(Boolean).join(', ');

const socialLinks = (c) =>
  [
    { label: 'LinkedIn', url: c.linkedin },
    { label: 'Facebook', url: c.facebook },
    { label: 'Twitter', url: c.twitter },
  ].filter((x) => x.url);

const buildDescription = (c) =>
  (c.description || '').slice(0, 160) ||
  `${c.name}${c.industry ? ` is a ${c.industry.toLowerCase()} company` : ' company profile'}${
    location(c) ? ` based in ${location(c)}` : ''
  }${c.employees ? ` with ${c.employees.toLocaleString()} employees` : ''}. View company details, technologies and similar companies.`;

export async function generateMetadata({ params }) {
  const { industry, city, slug } = await params;
  const res = await fetchDataCompany(industry, city, slug);
  const c = res?.company;
  if (!c) return { title: 'Company not found', robots: { index: false } };

  const title = `${c.name}${c.city ? ` – ${c.city}` : ''}${c.industry ? ` | ${c.industry}` : ''} Company Profile`;
  const description = buildDescription(c);
  const path = `/data/${industry}/${city}/${slug}`;
  const keywords = [
    ...(c.keywords || []),
    c.name,
    c.industry,
    c.city && `${c.industry || 'companies'} in ${c.city}`,
    ...toArray(c.technologies).slice(0, 5),
    ...toArray(c.services).slice(0, 5),
  ].filter(Boolean);

  return {
    title,
    description,
    keywords,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      url: `${SITE}${path}`,
      title,
      description,
      siteName: 'RankB2B',
      ...(c.logo ? { images: [{ url: c.logo, alt: `${c.name} logo` }] } : {}),
    },
    twitter: { card: 'summary', title, description, ...(c.logo ? { images: [c.logo] } : {}) },
  };
}

const StarRating = ({ rating, reviews }) => (
  <div className="flex items-center gap-2">
    <div className="flex items-center text-[#E11D2E]">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} className={`h-4 w-4 ${star <= Math.round(rating) ? 'fill-current' : 'text-gray-300'}`} />
      ))}
    </div>
    <span className="text-sm font-bold text-white">{rating.toFixed(1)}</span>
    {reviews != null && <span className="text-sm text-gray-300">({reviews} reviews)</span>}
  </div>
);

const DetailItem = ({ icon: Icon, label, children }) => (
  <div className="flex items-start gap-2.5">
    <div className="mt-0.5 p-1.5 bg-gray-50 rounded-md text-gray-400 shrink-0">
      <Icon className="h-3.5 w-3.5" />
    </div>
    <div>
      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">{label}</p>
      <div className="text-sm font-medium text-gray-900 leading-tight">{children}</div>
    </div>
  </div>
);

export default async function CompanyPage({ params }) {
  const { industry, city, slug } = await params;
  const res = await fetchDataCompany(industry, city, slug);
  const c = res?.company;
  if (!c) notFound();
  const similar = res.similar || [];

  const path = `/data/${industry}/${city}/${slug}`;

  const rating = c.rating ?? null;
  const reviews = c.reviews ?? null;
  const employeeCount = c.employees ? c.employees.toLocaleString() : null;

  const services = toArray(c.services);
  const technologies = toArray(c.technologies);
  const socials = socialLinks(c);

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: c.name,
      url: c.website,
      logo: c.logo,
      description: buildDescription(c),
      foundingDate: c.foundedYear ? String(c.foundedYear) : undefined,
      numberOfEmployees: c.employees ? { '@type': 'QuantitativeValue', value: c.employees } : undefined,
      industry: c.industry,
      naics: c.naics,
      keywords: c.keywords?.length ? c.keywords.join(', ') : undefined,
      sameAs: [c.linkedin, c.facebook, c.twitter].filter(Boolean),
      address: {
        '@type': 'PostalAddress',
        streetAddress: c.street,
        addressLocality: c.city,
        addressRegion: c.state,
        postalCode: c.postalCode,
        addressCountry: c.country,
      },
      ...(services.length
        ? { makesOffer: services.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s } })) }
        : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Company Data', item: `${SITE}/data` },
        { '@type': 'ListItem', position: 2, name: c.name, item: `${SITE}${path}` },
      ],
    },
  ];

  return (
    <div className="bg-[#f8f9fa] min-h-screen pb-20 font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      {/* Breadcrumbs — Removed the industry middle link */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-3">
          <nav aria-label="Breadcrumb" className="text-xs font-semibold text-gray-500 flex items-center flex-wrap gap-2 uppercase tracking-wide">
            <Link href="/data" className="hover:text-[#E11D2E] transition-colors">All Companies</Link>
            <ChevronRight className="h-3 w-3 text-gray-300" />
            <span className="text-[#0F1B3D]">{c.name}</span>
          </nav>
        </div>
      </div>

      {/* Hero Header */}
      <div className="bg-gradient-to-r from-[#0F1B3D] to-[#1d2f63] pt-12 pb-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {c.logo ? (
              <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl bg-white p-3 flex items-center justify-center shadow-xl border-4 border-white/10 shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.logo} alt={`${c.name} logo`} className="max-w-full max-h-full object-contain" />
              </div>
            ) : (
              <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl bg-white flex items-center justify-center text-5xl font-extrabold text-[#0F1B3D] shadow-xl shrink-0">
                {c.name?.[0]?.toUpperCase()}
              </div>
            )}
            
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                  {c.name}
                </h1>
                <CheckCircle2 className="h-6 w-6 text-[#E11D2E] fill-[#E11D2E] text-white" title="Verified" />
              </div>
              
              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-300">
                {rating != null && <StarRating rating={rating} reviews={reviews} />}
                {c.industry && (
                  <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full text-white backdrop-blur-sm">
                    <Building2 className="h-3.5 w-3.5" />
                    {c.industry}
                  </span>
                )}
                {location(c) && (
                  <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full text-white backdrop-blur-sm">
                    <MapPin className="h-3.5 w-3.5" />
                    {location(c)}
                  </span>
                )}
              </div>
            </div>

            {c.website && (
              <a
                href={c.website}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="hidden sm:flex items-center gap-2 bg-[#E11D2E] hover:bg-red-700 text-white font-bold px-6 py-3 rounded-xl transition-all shadow-lg hover:shadow-red-900/50 mt-4 sm:mt-0"
              >
                <Globe className="h-4 w-4" /> Visit Website
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12">
        
        <div className="grid lg:grid-cols-3 gap-6 items-start">
          
          {/* LEFT COLUMN: At a Glance & Socials (Sticky & Adjusted for header) */}
          <div className="lg:col-span-1 lg:sticky lg:top-24 space-y-4">
            
            {/* At a Glance Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <h2 className="text-xs font-bold text-[#0F1B3D] uppercase tracking-wider mb-4 border-b border-gray-100 pb-2">
                Company Details
              </h2>
              
              <div className="space-y-3">
                {c.foundedYear && (
                  <DetailItem icon={Calendar} label="Founded">
                    {c.foundedYear}
                  </DetailItem>
                )}
                {employeeCount && (
                  <DetailItem icon={Users} label="Employees">
                    {employeeCount}
                  </DetailItem>
                )}
                {fullAddress(c) && (
                  <DetailItem icon={MapPin} label="Address">
                    <span className="leading-snug text-gray-600 text-xs">{fullAddress(c)}</span>
                  </DetailItem>
                )}
                {c.phone && (
                  <DetailItem icon={Phone} label="Phone">
                    <a href={`tel:${c.phone}`} className="text-[#E11D2E] hover:underline">{c.phone}</a>
                  </DetailItem>
                )}
                {c.website && (
                  <DetailItem icon={Globe} label="Website">
                    <a href={c.website} target="_blank" rel="noopener noreferrer nofollow" className="text-[#E11D2E] hover:underline truncate inline-block max-w-[200px]">
                      {c.website.replace(/^https?:\/\//, '')}
                    </a>
                  </DetailItem>
                )}
                {c.sic && (
                  <DetailItem icon={Hash} label="SIC Code">
                    <span className="text-gray-600 text-xs">{c.sic}</span>
                  </DetailItem>
                )}
                {c.naics && (
                  <DetailItem icon={ShieldCheck} label="NAICS Code">
                    <span className="text-gray-600 text-xs">{c.naics}</span>
                  </DetailItem>
                )}
              </div>

              {socials.length > 0 && (
                <div className="mt-5 pt-4 border-t border-gray-100">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Social Links</p>
                  <div className="flex flex-wrap gap-2">
                    {socials.map((s) => (
                      <a
                        key={s.label}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="flex items-center gap-1 bg-gray-50 hover:bg-gray-100 text-gray-700 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors border border-gray-200"
                      >
                        {s.label} <ExternalLink className="h-3 w-3 text-gray-400" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Mobile CTA (Shows only on small screens) */}
            {c.website && (
              <a
                href={c.website}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="sm:hidden flex items-center justify-center gap-2 w-full bg-[#E11D2E] hover:bg-red-700 text-white font-bold px-6 py-4 rounded-xl transition-all shadow-md"
              >
                <Globe className="h-5 w-5" /> Visit Website
              </a>
            )}
          </div>

          {/* RIGHT COLUMN: About, Services, Tech (Natural Scroll) */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* About Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
              <h2 className="text-lg font-bold text-[#0F1B3D] mb-4 flex items-center gap-2">
                About {c.name}
              </h2>
              <p className="text-gray-600 leading-relaxed text-sm">
                {c.description || `${c.name} is a company${c.industry ? ` in ${c.industry}` : ''}${location(c) ? ` based in ${location(c)}` : ''}.`}
              </p>
            </div>

            {/* Services Card */}
            {services.length > 0 && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
                <h2 className="text-lg font-bold text-[#0F1B3D] mb-4 flex items-center gap-2">
                  <Wrench className="h-5 w-5 text-gray-400" /> Services Provided
                </h2>
                <ExpandableTagList items={services} initialCount={8} variant="red" />
              </div>
            )}

            {/* Technologies Card */}
            {technologies.length > 0 && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
                <h2 className="text-lg font-bold text-[#0F1B3D] mb-4 flex items-center gap-2">
                  <Cpu className="h-5 w-5 text-gray-400" /> Technologies Used
                </h2>
                <ExpandableTagList items={technologies} initialCount={8} variant="gray" />
              </div>
            )}

            {/* Keywords & Partners */}
            {(c.keywords?.length > 0 || c.partners?.length > 0) && (
              <div className="grid sm:grid-cols-2 gap-6">
                {c.keywords?.length > 0 && (
                  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <h2 className="text-sm font-bold text-[#0F1B3D] mb-3">Keywords</h2>
                    <ExpandableTagList items={c.keywords} initialCount={6} variant="gray" />
                  </div>
                )}
                {c.partners?.length > 0 && (
                  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <h2 className="text-sm font-bold text-[#0F1B3D] mb-3">Partners</h2>
                    <ExpandableTagList items={c.partners} initialCount={6} variant="gray" />
                  </div>
                )}
              </div>
            )}

          </div>
        </div>

        {/* Similar Companies */}
        {similar.length > 0 && (
          <div className="mt-8 bg-white rounded-2xl border border-gray-100 p-6 sm:p-8 shadow-sm">
            <h2 className="text-lg font-bold text-[#0F1B3D] mb-6">Similar Companies</h2>
            <div className="grid md:grid-cols-3 gap-6">
              {similar.slice(0, 3).map((s) => (
                <Link key={s._id} href={`/data/${s.industrySlug}/${s.citySlug}/${s.slug}`} className="flex items-center gap-4 group p-3 rounded-xl hover:bg-gray-50 border border-transparent hover:border-gray-100 transition-all">
                  {s.logo ? (
                    <div className="w-12 h-12 rounded-lg border border-gray-200 p-1.5 bg-white flex-shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s.logo} alt="" className="w-full h-full object-contain" />
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center font-bold text-gray-500 flex-shrink-0">
                      {s.name?.[0]}
                    </div>
                  )}
                  <div className="overflow-hidden">
                    <p className="font-bold text-sm text-[#0F1B3D] group-hover:text-[#E11D2E] transition-colors truncate">{s.name}</p>
                    <p className="text-xs text-gray-500 truncate">{location(s)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}