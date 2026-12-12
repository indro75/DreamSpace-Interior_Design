import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Banknote,
  Check,
  Compass,
  FolderHeart,
  Layers,
  MessageSquare,
  Sliders,
  Sparkles,
  Upload,
} from 'lucide-react';
import LandingNavbar from '../components/layout/LandingNavbar';
import BeforeAfterSlider from '../components/ui/BeforeAfterSlider';
import Modal from '../components/ui/Modal';
import ProvenanceBadge from '../components/ui/ProvenanceBadge';
import SkeletonImage from '../components/ui/SkeletonImage';
import EmptyState from '../components/ui/EmptyState';
import {
  INITIAL_SAMPLE_PROJECTS,
  INTERIOR_STYLES,
  ROOM_TYPES,
} from '../data/dreamspaceData';
import { useApp } from '../context/useApp';

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: Upload,
    title: 'Upload your room',
    description:
      'Snap or drop a photograph of your bedroom, living room, kitchen, or office. Windows, doors, and camera perspective stay intact.',
  },
  {
    step: '02',
    icon: Sliders,
    title: 'Choose your style',
    description:
      'Select from eight curated architectural styles, tactile material palettes, lighting warmth, and realistic BDT (৳) budgets.',
  },
  {
    step: '03',
    icon: Sparkles,
    title: 'Generate your dream space',
    description:
      'Compare before and after transformations side-by-side, inspect estimated furniture pairings, and save favorites to your studio.',
  },
];

const PLATFORM_FEATURES = [
  {
    icon: Layers,
    title: 'AI room redesign',
    description:
      'Reimagines finishes, furniture, and lighting while respecting existing walls, windows, and spatial proportions.',
  },
  {
    icon: Compass,
    title: 'Personalized recommendations',
    description:
      'Context-aware color palettes, flooring suggestions, and conversational advice tailored to your exact room.',
  },
  {
    icon: Sparkles,
    title: 'Furniture suggestions',
    description:
      'Actionable item breakdowns pairing anchor pieces, lighting fixtures, and textiles with each aesthetic.',
  },
  {
    icon: Banknote,
    title: 'Budget-aware design',
    description:
      'Plan transparently in Bangladeshi Taka (৳) with clear estimated ranges and budget-friendly alternatives.',
  },
  {
    icon: FolderHeart,
    title: 'Saved projects',
    description:
      'Organize room concepts, filter by style or room type, rename revisions, and compare results anytime.',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { updateStudio, setActiveResultId } = useApp();

  const [showcaseIndex, setShowcaseIndex] = useState(0);
  const [roomFilter, setRoomFilter] = useState('All');
  const [styleFilter, setStyleFilter] = useState('All');
  const [selectedGalleryItem, setSelectedGalleryItem] = useState(null);

  const showcaseSamples = INITIAL_SAMPLE_PROJECTS.slice(0, 3);
  const activeShowcase = showcaseSamples[showcaseIndex];

  const galleryRoomOptions = ['All', 'Bedroom', 'Living Room', 'Home Office', 'Kitchen', 'Dining Room'];
  const galleryStyleOptions = ['All', ...INTERIOR_STYLES.map((s) => s.name)];

  const filteredGallery = useMemo(() => {
    return INITIAL_SAMPLE_PROJECTS.filter((item) => {
      const matchRoom = roomFilter === 'All' || item.roomType === roomFilter;
      const matchStyle = styleFilter === 'All' || item.selectedStyle === styleFilter;
      return matchRoom && matchStyle;
    });
  }, [roomFilter, styleFilter]);

  const handleOpenStyleInStudio = (styleName, roomType) => {
    updateStudio({
      selectedStyle: styleName,
      ...(roomType ? { roomType } : {}),
    });
    navigate(`/studio?style=${encodeURIComponent(styleName)}`);
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#30352F] flex flex-col">
      <LandingNavbar />

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {/* 1. HERO SECTION */}
        <section id="hero" className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 min-w-0 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#EDEAE2] border border-[#E2DDD4] text-xs font-medium text-[#30352F]">
                <Sparkles className="w-3.5 h-3.5 text-[#B78362]" />
                <span>Your Room. Your Imagination. A New Reality.</span>
              </div>

              <h1 className="font-heading text-4xl sm:text-5xl lg:text-[54px] font-bold text-[#30352F] leading-[1.06]">
                Make Room for Possibility.
              </h1>

              <p className="text-base sm:text-lg text-[#5E6158] leading-relaxed max-w-xl">
                Upload a photograph of your room and preview thoughtful architectural transformations—preserving your windows, layout, and perspective while reimagining materials, light, and furniture.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <Link
                  to="/studio"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-sm font-semibold hover:bg-[#8D5A3B] transition-colors"
                >
                  Design My Room
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    document.getElementById('transformations')?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg border border-[#E2DDD4] bg-[#FCFBF8] text-sm font-semibold text-[#30352F] hover:bg-[#EDEAE2] transition-colors"
                >
                  Explore Inspiration
                </button>
              </div>

              <div className="pt-4 border-t border-[#E2DDD4] grid grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="font-heading font-bold text-base text-[#30352F]">8 Styles</p>
                  <p className="text-[#5E6158] mt-0.5">Curated aesthetics</p>
                </div>
                <div>
                  <p className="font-heading font-bold text-base text-[#30352F]">BDT (৳)</p>
                  <p className="text-[#5E6158] mt-0.5">Budget guidance</p>
                </div>
                <div>
                  <p className="font-heading font-bold text-base text-[#30352F]">Structure</p>
                  <p className="text-[#5E6158] mt-0.5">Architecture preserved</p>
                </div>
              </div>
            </div>

            {/* Editorial Asymmetric Hero Composition */}
            <div className="lg:col-span-7 min-w-0 relative">
              <div className="grid grid-cols-12 gap-3 sm:gap-4 items-end">
                <div className="col-span-8 sm:col-span-8">
                  <div className="rounded-xl overflow-hidden border border-[#E2DDD4] bg-[#FCFBF8] p-2 shadow-sm">
                    <SkeletonImage
                      src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=80"
                      alt="Warm Japandi oak and linen living room"
                      loading="eager"
                      fetchPriority="high"
                      wrapperClassName="w-full aspect-[4/3] rounded-lg"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="col-span-4 space-y-3 sm:space-y-4">
                  <div className="rounded-xl overflow-hidden border border-[#E2DDD4] bg-[#FCFBF8] p-1.5 shadow-sm">
                    <SkeletonImage
                      src="https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=700&q=80"
                      alt="Scandinavian daylight reading chair"
                      loading="eager"
                      wrapperClassName="w-full aspect-[3/4] rounded-lg"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3 sm:p-4 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] hidden sm:block">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[#B78362] font-semibold">
                      Featured Palette
                    </p>
                    <p className="font-heading text-xs font-bold text-[#30352F] mt-1">
                      Warm Ivory & Clay
                    </p>
                    <div className="flex items-center gap-1.5 mt-2">
                      {['#F7F5F0', '#EDEAE2', '#B78362', '#899582', '#30352F'].map((hex) => (
                        <span
                          key={hex}
                          className="w-4 h-4 rounded-full border border-[#E2DDD4]"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. INTERACTIVE BEFORE-AND-AFTER SHOWCASE */}
        <section className="bg-[#EDEAE2]/65 border-y border-[#E2DDD4] py-14 lg:py-20">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#B78362] font-semibold mb-1.5">
                  Interactive Comparison
                </p>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#30352F]">
                  See the space transform without losing its bones
                </h2>
              </div>
              <ProvenanceBadge variant="sample" label="Sample Showcase Transformations" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 min-w-0">
                <BeforeAfterSlider
                  beforeImg={activeShowcase.originalImageUrl}
                  afterImg={activeShowcase.generatedImageUrl}
                  beforeLabel="Before · Original"
                  afterLabel={`After · ${activeShowcase.selectedStyle}`}
                />
              </div>

              <div className="lg:col-span-4 min-w-0 space-y-4">
                <div className="p-5 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#B78362]">
                      {activeShowcase.roomType}
                    </span>
                    <span className="text-xs text-[#5E6158]">{activeShowcase.budget}</span>
                  </div>
                  <h3 className="font-heading text-xl font-bold text-[#30352F]">
                    {activeShowcase.title}
                  </h3>
                  <p className="text-sm text-[#5E6158] leading-relaxed">
                    {activeShowcase.prompt}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleOpenStyleInStudio(activeShowcase.selectedStyle, activeShowcase.roomType)}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#30352F] text-[#FCFBF8] text-xs font-semibold hover:bg-[#252924] transition-colors inline-flex items-center justify-center gap-2"
                  >
                    Try {activeShowcase.selectedStyle} in Studio
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5E6158]">
                    Switch Sample Room
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2">
                    {showcaseSamples.map((sample, idx) => (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => setShowcaseIndex(idx)}
                        className={`p-3 rounded-lg border text-left transition-colors ${
                          idx === showcaseIndex
                            ? 'bg-[#FCFBF8] border-[#B78362] shadow-xs'
                            : 'bg-[#F7F5F0] border-[#E2DDD4] hover:bg-[#FCFBF8]'
                        }`}
                      >
                        <p className="font-heading text-xs font-semibold text-[#30352F]">
                          {sample.title}
                        </p>
                        <p className="text-[11px] text-[#5E6158] mt-0.5">
                          {sample.roomType} · {sample.selectedStyle}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. HOW IT WORKS */}
        <section id="how-it-works" className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="max-w-2xl mb-10">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#899582] font-semibold mb-1.5">
              Studio Workflow
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#30352F]">
              Three thoughtful steps from room photo to interior concept
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="p-6 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] flex flex-col justify-between space-y-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-heading text-xs font-bold tracking-widest text-[#B78362]">
                      STEP {item.step}
                    </span>
                    <div className="w-10 h-10 rounded-lg bg-[#EDEAE2] text-[#30352F] flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <h3 className="font-heading text-lg font-bold text-[#30352F]">{item.title}</h3>
                    <p className="text-sm text-[#5E6158] mt-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. INTERIOR DESIGN STYLES (ALL 8) */}
        <section id="styles" className="bg-[#EDEAE2]/55 border-y border-[#E2DDD4] py-14 lg:py-20">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#B78362] font-semibold mb-1.5">
                  Design Vocabulary
                </p>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#30352F]">
                  Eight curated interior design styles
                </h2>
              </div>
              <Link
                to="/studio"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B78362] hover:text-[#9E6D4E]"
              >
                Open AI Design Studio <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {INTERIOR_STYLES.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => handleOpenStyleInStudio(style.name)}
                  className="group text-left rounded-xl overflow-hidden bg-[#FCFBF8] border border-[#E2DDD4] hover:border-[#B78362] transition-all shadow-xs flex flex-col"
                >
                  <SkeletonImage
                    src={style.image}
                    alt={`${style.name} interior aesthetic`}
                    wrapperClassName="w-full aspect-[4/3]"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-heading text-base font-bold text-[#30352F]">
                          {style.name}
                        </h3>
                        <ArrowRight className="w-3.5 h-3.5 text-[#5E6158] group-hover:text-[#B78362] group-hover:translate-x-0.5 transition-all" />
                      </div>
                      <p className="text-xs text-[#5E6158] mt-1 leading-relaxed">
                        {style.description}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-[#E2DDD4] flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#5E6158] truncate">{style.materials}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        {style.palette.map((hex) => (
                          <span
                            key={hex}
                            className="w-3 h-3 rounded-full border border-[#E2DDD4]"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 5. FEATURED TRANSFORMATIONS GALLERY */}
        <section id="transformations" className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#899582] font-semibold mb-1.5">
                Featured Transformations
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#30352F]">
                Filter sample room makeovers by space & aesthetic
              </h2>
            </div>
            <ProvenanceBadge variant="sample" label="Curated Sample Gallery" />
          </div>

          {/* Filter Bar */}
          <div className="p-4 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] mb-8 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#5E6158] mr-1">Room:</span>
              {galleryRoomOptions.map((room) => (
                <button
                  key={room}
                  type="button"
                  onClick={() => setRoomFilter(room)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    roomFilter === room
                      ? 'bg-[#30352F] text-[#FCFBF8]'
                      : 'bg-[#F7F5F0] text-[#30352F] border border-[#E2DDD4] hover:bg-[#EDEAE2]'
                  }`}
                >
                  {room}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2DDD4]">
              <span className="text-xs font-semibold text-[#5E6158] mr-1">Style:</span>
              {galleryStyleOptions.map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setStyleFilter(style)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    styleFilter === style
                      ? 'bg-[#9A6544] text-[#FCFBF8]'
                      : 'bg-[#F7F5F0] text-[#30352F] border border-[#E2DDD4] hover:bg-[#EDEAE2]'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          {filteredGallery.length === 0 ? (
            <EmptyState
              icon={Compass}
              title="No sample transformations match this combination"
              description="Try clearing the room or style filter to view all curated interior makeovers."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setRoomFilter('All');
                    setStyleFilter('All');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-xs font-semibold"
                >
                  Reset Filters
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredGallery.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl overflow-hidden bg-[#FCFBF8] border border-[#E2DDD4] hover:border-[#B78362] transition-colors flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedGalleryItem(item)}
                    className="text-left group relative"
                  >
                    <SkeletonImage
                      src={item.generatedImageUrl}
                      alt={item.title}
                      wrapperClassName="w-full aspect-[16/10]"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#FCFBF8]/95 border border-[#E2DDD4] text-[11px] font-medium text-[#30352F]">
                      {item.selectedStyle}
                    </span>
                  </button>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#5E6158]">
                        <span>{item.roomType}</span>
                        <span>{item.budget}</span>
                      </div>
                      <h3 className="font-heading text-base font-bold text-[#30352F] mt-1">
                        {item.title}
                      </h3>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E2DDD4]">
                      <button
                        type="button"
                        onClick={() => setSelectedGalleryItem(item)}
                        className="text-xs font-semibold text-[#B78362] hover:text-[#9E6D4E]"
                      >
                        Compare Before / After
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveResultId(item.id);
                          navigate(`/results/${item.id}`);
                        }}
                        className="text-xs font-medium text-[#30352F] hover:text-[#B78362]"
                      >
                        Full Details →
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* 6. FEATURES SECTION */}
        <section id="features" className="bg-[#EDEAE2]/65 border-y border-[#E2DDD4] py-14 lg:py-20">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#B78362] font-semibold mb-1.5">
                Capabilities
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#30352F]">
                Designed like a studio partner, not a generic dashboard
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {PLATFORM_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="p-6 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-3"
                  >
                    <div className="w-10 h-10 rounded-lg bg-[#F7F5F0] border border-[#E2DDD4] text-[#B78362] flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-heading text-base font-bold text-[#30352F]">
                      {feat.title}
                    </h3>
                    <p className="text-sm text-[#5E6158] leading-relaxed">{feat.description}</p>
                  </div>
                );
              })}

              <Link
                to="/assistant"
                className="p-6 rounded-xl bg-[#30352F] text-[#FCFBF8] flex flex-col justify-between space-y-4 hover:bg-[#252924] transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-[#FCFBF8]/10 text-[#B78362] flex items-center justify-center">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-heading text-base font-bold">Meet the AI Design Assistant</h3>
                  <p className="text-sm text-[#D0D2CB] mt-1.5 leading-relaxed">
                    Ask about wall paint undertones, small-room proportions, and BDT (৳) sourcing advice.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B78362]">
                  Open Assistant <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            </div>
          </div>
        </section>

        {/* 7. ABOUT & FINAL CTA */}
        <section id="about" className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="rounded-2xl bg-[#FCFBF8] border border-[#E2DDD4] p-6 sm:p-10 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#899582] font-semibold">
                About DreamSpace
              </p>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#30352F]">
                Architectural restraint meets intelligent design assistance
              </h2>
              <p className="text-sm sm:text-base text-[#5E6158] leading-relaxed">
                DreamSpace was crafted to help homeowners, renters, and interior enthusiasts visualize real improvements within their actual rooms—combining calm editorial taste, architectural structure preservation, and transparent BDT (৳) budget planning.
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-xs sm:text-sm text-[#30352F]">
                {[
                  'Preserves doors, windows & geometry',
                  'Honest AI & sample provenance labels',
                  'BDT (৳) furniture & lighting estimates',
                  'Responsive across phone, tablet & desktop',
                ].map((point) => (
                  <li key={point} className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#899582] shrink-0" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5 p-6 sm:p-8 rounded-xl bg-[#EDEAE2] border border-[#E2DDD4] space-y-4">
              <h3 className="font-heading text-xl font-bold text-[#30352F]">
                Ready to reimagine your space?
              </h3>
              <p className="text-sm text-[#5E6158] leading-relaxed">
                Enter the studio to upload a photograph, pick your room type and interior style, and build a complete design brief.
              </p>
              <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5">
                <Link
                  to="/studio"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-sm font-semibold hover:bg-[#8D5A3B] transition-colors"
                >
                  Design My Room
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-[#E2DDD4] bg-[#FCFBF8] text-sm font-semibold text-[#30352F] hover:bg-[#F7F5F0] transition-colors"
                >
                  Explore Preview Dashboard
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 8. FOOTER */}
      <footer className="bg-[#252924] text-[#FCFBF8] border-t border-[#3A3F38]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#9A6544] text-[#FCFBF8] flex items-center justify-center font-heading font-bold text-xs">
                DS
              </div>
              <span className="font-heading font-bold text-base">DreamSpace</span>
            </div>
            <p className="text-xs text-[#A8ABA3] leading-relaxed">
              Your Room. Your Imagination. A New Reality. Editorial AI interior design studio.
            </p>
          </div>

          <div>
            <p className="font-heading text-xs font-semibold uppercase tracking-wider text-[#D0D2CB] mb-3">
              Platform
            </p>
            <ul className="space-y-2 text-xs text-[#A8ABA3]">
              <li><Link to="/studio" className="hover:text-[#FCFBF8]">AI Design Studio</Link></li>
              <li><Link to="/dashboard" className="hover:text-[#FCFBF8]">Workspace Dashboard</Link></li>
              <li><Link to="/projects" className="hover:text-[#FCFBF8]">My Projects</Link></li>
              <li><Link to="/assistant" className="hover:text-[#FCFBF8]">AI Design Assistant</Link></li>
            </ul>
          </div>

          <div>
            <p className="font-heading text-xs font-semibold uppercase tracking-wider text-[#D0D2CB] mb-3">
              Room Types
            </p>
            <ul className="space-y-2 text-xs text-[#A8ABA3]">
              {ROOM_TYPES.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => handleOpenStyleInStudio('Japandi', r.label)}
                    className="hover:text-[#FCFBF8]"
                  >
                    {r.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="font-heading text-xs font-semibold uppercase tracking-wider text-[#D0D2CB] mb-3">
              Account
            </p>
            <ul className="space-y-2 text-xs text-[#A8ABA3]">
              <li><Link to="/login" className="hover:text-[#FCFBF8]">Login</Link></li>
              <li><Link to="/register" className="hover:text-[#FCFBF8]">Create Account</Link></li>
              <li><Link to="/forgot-password" className="hover:text-[#FCFBF8]">Forgot Password</Link></li>
              <li><Link to="/settings" className="hover:text-[#FCFBF8]">Profile Settings</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#3A3F38]">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#A8ABA3]">
            <span>© 2026 DreamSpace Studio. Phase 1 Responsive Frontend Showcase.</span>
            <span>Sample images are clearly marked and distinct from real AI generations.</span>
          </div>
        </div>
      </footer>

      {/* Comparison Modal for Featured Transformations */}
      <Modal
        open={Boolean(selectedGalleryItem)}
        onClose={() => setSelectedGalleryItem(null)}
        title={selectedGalleryItem?.title || ''}
        subtitle={
          selectedGalleryItem
            ? `${selectedGalleryItem.roomType} · ${selectedGalleryItem.selectedStyle}`
            : ''
        }
        maxWidth="max-w-3xl"
      >
        {selectedGalleryItem && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ProvenanceBadge variant="sample" label="Sample Showcase Transformation" />
              <span className="text-xs text-[#5E6158]">Budget Tier: {selectedGalleryItem.budget}</span>
            </div>

            <BeforeAfterSlider
              beforeImg={selectedGalleryItem.originalImageUrl}
              afterImg={selectedGalleryItem.generatedImageUrl}
              beforeLabel="Original"
              afterLabel={selectedGalleryItem.selectedStyle}
            />

            <p className="text-sm text-[#5E6158] leading-relaxed">
              {selectedGalleryItem.prompt}
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  const item = selectedGalleryItem;
                  setSelectedGalleryItem(null);
                  handleOpenStyleInStudio(item.selectedStyle, item.roomType);
                }}
                className="flex-1 py-2.5 px-4 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-sm font-semibold hover:bg-[#8D5A3B]"
              >
                Use {selectedGalleryItem.selectedStyle} in Studio
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = selectedGalleryItem.id;
                  setSelectedGalleryItem(null);
                  setActiveResultId(id);
                  navigate(`/results/${id}`);
                }}
                className="py-2.5 px-4 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm font-medium text-[#30352F] hover:bg-[#EDEAE2]"
              >
                View Furniture Breakdown
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
