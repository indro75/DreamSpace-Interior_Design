import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  FolderHeart,
  Heart,
  Layers,
  MessageSquare,
  Plus,
  Sparkles,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import EmptyState from '../components/ui/EmptyState';
import ProvenanceBadge from '../components/ui/ProvenanceBadge';
import SkeletonImage from '../components/ui/SkeletonImage';
import { INTERIOR_STYLES } from '../data/dreamspaceData';
import { useApp } from '../context/useApp';
import { useToast } from '../context/useToast';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const {
    user,
    isAuthenticated,
    backendHealth,
    projects,
    sampleProjects,
    activities,
    toggleFavorite,
    setActiveResultId,
    updateStudio,
  } = useApp();

  const favoritesCount = projects.filter((p) => p.favorite).length;
  const roomTypeCount = new Set(projects.map((p) => p.roomType)).size;
  const recentProjects = projects.slice(0, 4);

  const handleInspirationClick = (styleName) => {
    updateStudio({ selectedStyle: styleName });
    navigate(`/studio?style=${encodeURIComponent(styleName)}`);
  };

  const handleToggleFavorite = async (project) => {
    try {
      const nextFav = await toggleFavorite(project.id);
      showToast(
        nextFav ? 'Saved to favorites.' : 'Removed from favorites.',
        'success'
      );
    } catch (err) {
      showToast(err.message || 'Could not update favorite.', 'error');
    }
  };

  return (
    <AppShell
      subtitle="Studio Overview"
      title={`Welcome back, ${user.name.split(' ')[0]}`}
      actions={
        <>
          <Link
            to="/assistant"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#FCFBF8] text-xs sm:text-sm font-medium text-[#30352F] hover:bg-[#EDEAE2] transition-colors"
          >
            <MessageSquare className="w-4 h-4 text-[#899582]" />
            Ask AI Advisor
          </Link>
          <Link
            to="/studio"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-xs sm:text-sm font-semibold hover:bg-[#8D5A3B] transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Design
          </Link>
        </>
      }
    >
      <div className="space-y-8">
        {/* Clean Editorial Summary Row */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#5E6158]">
                {isAuthenticated ? 'Your Saved Designs' : 'Sample Designs'}
              </p>
              <p className="font-heading text-2xl sm:text-3xl font-bold text-[#30352F] mt-1">
                {projects.length}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[#EDEAE2] text-[#30352F] flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>

          <div className="p-5 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#5E6158]">Saved Favorites</p>
              <p className="font-heading text-2xl sm:text-3xl font-bold text-[#30352F] mt-1">
                {favoritesCount}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[#FBF3EE] text-[#B78362] flex items-center justify-center">
              <Heart className="w-4 h-4" />
            </div>
          </div>

          <div className="p-5 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#5E6158]">Explored Room Types</p>
              <p className="font-heading text-2xl sm:text-3xl font-bold text-[#30352F] mt-1">
                {roomTypeCount}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[#EFF3ED] text-[#4C5947] flex items-center justify-center">
              <FolderHeart className="w-4 h-4" />
            </div>
          </div>
        </section>

        {/* Quick Studio Banner */}
        <section className="rounded-xl bg-[#EDEAE2] border border-[#E2DDD4] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <ProvenanceBadge
                variant={isAuthenticated ? 'verified' : 'sample'}
                label={isAuthenticated ? 'PostgreSQL Workspace Active' : 'Guest Preview · Sample Data'}
              />
              <ProvenanceBadge
                variant={backendHealth?.ai?.connected ? 'ai' : 'disconnected'}
                label={
                  backendHealth?.ai?.connected
                    ? `AI Ready (${backendHealth.ai.provider})`
                    : 'AI Image Key Needed'
                }
              />
            </div>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-[#30352F] pt-1">
              Ready to reimagine a room photograph?
            </h2>
            <p className="text-xs sm:text-sm text-[#5E6158] leading-relaxed">
              Launch the AI Design Studio to upload a room photo, enhance your prompt with Gemini, and transform your space with BDT (৳) budget guidance.
            </p>
          </div>
          <Link
            to="/studio"
            className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#30352F] text-[#FCFBF8] text-sm font-semibold hover:bg-[#252924] transition-colors"
          >
            <Sparkles className="w-4 h-4 text-[#B78362]" />
            Open AI Design Studio
          </Link>
        </section>

        {/* Main Split: Recently Created Projects + Recent Activity */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Recent Projects (8 Cols) */}
          <section className="xl:col-span-8 min-w-0 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-[#30352F]">
                {isAuthenticated ? 'Your Recent Projects' : 'Sample Showcase Projects'}
              </h2>
              <Link
                to="/projects"
                className="text-xs font-semibold text-[#B78362] hover:text-[#9E6D4E] inline-flex items-center gap-1"
              >
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentProjects.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                title="No saved room designs yet"
                description="Your personal PostgreSQL workspace is ready. Create your first room transformation in the AI Design Studio or explore Sample Showcase inspirations below."
                action={
                  <div className="flex flex-wrap justify-center gap-2.5">
                    <Link
                      to="/studio"
                      className="px-4 py-2 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-xs font-semibold hover:bg-[#8D5A3B]"
                    >
                      Create First Design
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveResultId(sampleProjects[0].id);
                        navigate(`/results/${sampleProjects[0].id}`);
                      }}
                      className="px-4 py-2 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-xs font-medium text-[#30352F]"
                    >
                      View Sample Showcase
                    </button>
                  </div>
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {recentProjects.map((project) => (
                  <article
                    key={project.id}
                    className="rounded-xl overflow-hidden bg-[#FCFBF8] border border-[#E2DDD4] hover:border-[#B78362] transition-colors flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveResultId(project.id);
                        navigate(`/results/${project.id}`);
                      }}
                      className="relative text-left group"
                    >
                      <SkeletonImage
                        src={project.generatedImageUrl}
                        alt={project.title}
                        wrapperClassName="w-full aspect-[16/10]"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#FCFBF8]/95 border border-[#E2DDD4] text-[10px] font-medium text-[#30352F]">
                        {project.isSample ? 'Sample Showcase' : 'Saved Project'}
                      </span>
                    </button>

                    <div className="p-4 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveResultId(project.id);
                            navigate(`/results/${project.id}`);
                          }}
                          className="font-heading text-sm font-bold text-[#30352F] hover:text-[#B78362] text-left truncate block max-w-full"
                        >
                          {project.title}
                        </button>
                        <p className="text-xs text-[#5E6158] mt-0.5">
                          {project.roomType} · {project.selectedStyle}
                        </p>
                        <p className="text-[11px] text-[#5E6158] mt-1">{project.budget}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(project)}
                        aria-label={project.favorite ? 'Remove from favorites' : 'Save to favorites'}
                        className="p-2 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] hover:bg-[#EDEAE2] shrink-0"
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            project.favorite ? 'fill-[#B78362] text-[#B78362]' : 'text-[#5E6158]'
                          }`}
                        />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Recent Activity (4 Cols) */}
          <section className="xl:col-span-4 min-w-0 space-y-4">
            <h2 className="font-heading text-lg font-bold text-[#30352F]">Recent Activity</h2>
            <div className="rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] divide-y divide-[#E2DDD4]">
              {activities.slice(0, 5).map((item) => (
                <div key={item.id} className="p-4 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-md bg-[#EDEAE2] text-[#30352F] flex items-center justify-center shrink-0 mt-0.5">
                    <Clock className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#30352F] leading-snug">{item.label}</p>
                    <p className="text-[11px] text-[#5E6158] mt-0.5">{item.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Design Inspiration Section */}
        <section className="space-y-4">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#30352F]">
              Design Inspiration
            </h2>
            <p className="text-xs text-[#5E6158]">
              Click any curated aesthetic to launch AI Design Studio with that style selected.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {INTERIOR_STYLES.slice(0, 4).map((style) => (
              <button
                key={style.id}
                type="button"
                onClick={() => handleInspirationClick(style.name)}
                className="group text-left rounded-xl overflow-hidden bg-[#FCFBF8] border border-[#E2DDD4] hover:border-[#B78362] transition-colors"
              >
                <SkeletonImage
                  src={style.image}
                  alt={style.name}
                  wrapperClassName="w-full aspect-[16/10]"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
                <div className="p-3.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-sm font-bold text-[#30352F]">{style.name}</h3>
                    <ArrowRight className="w-3.5 h-3.5 text-[#5E6158] group-hover:text-[#B78362]" />
                  </div>
                  <p className="text-[11px] text-[#5E6158] mt-1 line-clamp-2">{style.description}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
