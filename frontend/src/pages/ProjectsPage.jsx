import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Download,
  Edit2,
  Eye,
  FolderHeart,
  Grid,
  Heart,
  List,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import ProvenanceBadge from '../components/ui/ProvenanceBadge';
import SkeletonImage from '../components/ui/SkeletonImage';
import Tooltip from '../components/ui/Tooltip';
import { INTERIOR_STYLES, ROOM_TYPES } from '../data/dreamspaceData';
import { useApp } from '../context/useApp';
import { useToast } from '../context/useToast';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const {
    isAuthenticated,
    userProjects,
    sampleProjects,
    toggleFavorite,
    renameProject,
    deleteProject,
    setActiveResultId,
  } = useApp();

  const [sourceScope, setSourceScope] = useState(isAuthenticated ? 'user' : 'sample');
  const [viewMode, setViewMode] = useState('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [roomFilter, setRoomFilter] = useState('All');
  const [styleFilter, setStyleFilter] = useState('All');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState('newest');

  const [renameTarget, setRenameTarget] = useState(null);
  const [renameInput, setRenameInput] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const activeScope = isAuthenticated ? sourceScope : 'sample';
  const baseList = activeScope === 'user' ? userProjects : sampleProjects;

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return baseList
      .filter((p) => {
        const matchesQuery =
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.roomType.toLowerCase().includes(q) ||
          p.selectedStyle.toLowerCase().includes(q);
        const matchesRoom = roomFilter === 'All' || p.roomType === roomFilter;
        const matchesStyle = styleFilter === 'All' || p.selectedStyle === styleFilter;
        const matchesFav = !favoritesOnly || p.favorite;
        return matchesQuery && matchesRoom && matchesStyle && matchesFav;
      })
      .sort((a, b) => {
        const timeA = new Date(a.createdAt).getTime();
        const timeB = new Date(b.createdAt).getTime();
        return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
      });
  }, [baseList, searchQuery, roomFilter, styleFilter, favoritesOnly, sortOrder]);

  const handleViewProject = (project) => {
    setActiveResultId(project.id);
    navigate(`/results/${project.id}`);
  };

  const handleOpenRename = (project) => {
    setRenameTarget(project);
    setRenameInput(project.title);
  };

  const handleConfirmRename = async (e) => {
    e.preventDefault();
    if (!renameInput.trim() || !renameTarget) return;
    try {
      await renameProject(renameTarget.id, renameInput);
      showToast('Project renamed.', 'success');
      setRenameTarget(null);
    } catch (err) {
      showToast(err.message || 'Could not rename project.', 'error');
    }
  };

  const handleToggleFavorite = async (project) => {
    try {
      const nextFav = await toggleFavorite(project.id);
      showToast(nextFav ? 'Added to favorites.' : 'Removed from favorites.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update favorite.', 'error');
    }
  };

  const handleDownloadImage = (project) => {
    window.open(project.generatedImageUrl, '_blank', 'noopener,noreferrer');
    showToast(`Opened "${project.title}" image for download.`, 'info');
  };

  const resetFilters = () => {
    setSearchQuery('');
    setRoomFilter('All');
    setStyleFilter('All');
    setFavoritesOnly(false);
  };

  return (
    <AppShell
      subtitle="Design Archive"
      title="My Projects"
      actions={
        <Link
          to="/studio"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-xs sm:text-sm font-semibold hover:bg-[#8D5A3B]"
        >
          <Plus className="w-4 h-4" />
          New Design
        </Link>
      }
    >
      <div className="space-y-6">
        {/* Source Scope Switcher (Clearly separating Saved PostgreSQL Projects vs Sample Showcase) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {isAuthenticated ? (
            <div className="inline-flex rounded-lg bg-[#EDEAE2] p-1 border border-[#E2DDD4] self-start">
              <button
                type="button"
                onClick={() => setSourceScope('user')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  activeScope === 'user'
                    ? 'bg-[#FCFBF8] text-[#30352F] shadow-xs'
                    : 'text-[#5E6158]'
                }`}
              >
                My Saved Projects ({userProjects.length})
              </button>
              <button
                type="button"
                onClick={() => setSourceScope('sample')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  activeScope === 'sample'
                    ? 'bg-[#FCFBF8] text-[#30352F] shadow-xs'
                    : 'text-[#5E6158]'
                }`}
              >
                Sample Showcase ({sampleProjects.length})
              </button>
            </div>
          ) : (
            <ProvenanceBadge
              variant="sample"
              label="Guest Preview · Showing Sample Showcase"
            />
          )}
        </div>

        {/* Filter & Search Toolbar */}
        <section className="p-4 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#5E6158] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by project name, room, or style..."
                aria-label="Search projects"
                className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm text-[#30352F]"
              />
            </div>

            {/* Filters + View Toggle */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={roomFilter}
                onChange={(e) => setRoomFilter(e.target.value)}
                aria-label="Filter by room type"
                className="px-3 py-2 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-xs font-medium text-[#30352F]"
              >
                <option value="All">All Rooms</option>
                {ROOM_TYPES.map((rt) => (
                  <option key={rt.id} value={rt.label}>
                    {rt.label}
                  </option>
                ))}
              </select>

              <select
                value={styleFilter}
                onChange={(e) => setStyleFilter(e.target.value)}
                aria-label="Filter by interior style"
                className="px-3 py-2 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-xs font-medium text-[#30352F]"
              >
                <option value="All">All Styles</option>
                {INTERIOR_STYLES.map((st) => (
                  <option key={st.id} value={st.name}>
                    {st.name}
                  </option>
                ))}
              </select>

              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                aria-label="Sort by creation date"
                className="px-3 py-2 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-xs font-medium text-[#30352F]"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>

              <button
                type="button"
                onClick={() => setFavoritesOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                  favoritesOnly
                    ? 'bg-[#9A6544] text-[#FCFBF8] border-[#B78362]'
                    : 'bg-[#F7F5F0] text-[#30352F] border-[#E2DDD4]'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-current' : ''}`} />
                Favorites
              </button>

              <div className="inline-flex rounded-lg bg-[#EDEAE2] p-1 border border-[#E2DDD4]">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  className={`p-1.5 rounded-md ${
                    viewMode === 'grid' ? 'bg-[#FCFBF8] text-[#30352F] shadow-xs' : 'text-[#5E6158]'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  className={`p-1.5 rounded-md ${
                    viewMode === 'list' ? 'bg-[#FCFBF8] text-[#30352F] shadow-xs' : 'text-[#5E6158]'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Empty State or Project Gallery */}
        {filteredProjects.length === 0 ? (
          activeScope === 'user' && userProjects.length === 0 ? (
            <EmptyState
              icon={FolderHeart}
              title="No saved designs in your account yet"
              description="Generate a design in the AI Design Studio to save it to your PostgreSQL archive, or switch to Sample Showcase to inspect examples."
              action={
                <div className="flex flex-wrap justify-center gap-2.5">
                  <Link
                    to="/studio"
                    className="px-4 py-2 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-xs font-semibold"
                  >
                    Open AI Design Studio
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSourceScope('sample')}
                    className="px-4 py-2 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-xs font-medium text-[#30352F]"
                  >
                    View Sample Showcase
                  </button>
                </div>
              }
            />
          ) : (
            <EmptyState
              icon={FolderHeart}
              title="No matching projects found"
              description="Try clearing your search or filters, or create a new design brief in the AI Design Studio."
              action={
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-xs font-semibold"
                >
                  Reset All Filters
                </button>
              }
            />
          )
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredProjects.map((project) => {
              const formattedDate = new Date(project.createdAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
              return (
                <article
                  key={project.id}
                  className="rounded-xl overflow-hidden bg-[#FCFBF8] border border-[#E2DDD4] hover:border-[#B78362] transition-colors flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => handleViewProject(project)}
                    className="relative group text-left"
                  >
                    <SkeletonImage
                      src={project.generatedImageUrl}
                      alt={project.title}
                      wrapperClassName="w-full aspect-[16/10]"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                    <div className="absolute top-3 left-3">
                      <ProvenanceBadge
                        variant={project.isSample ? 'sample' : 'ai'}
                        label={project.isSample ? 'Sample Showcase' : 'Saved Project'}
                      />
                    </div>
                  </button>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-[#5E6158]">
                        <span>
                          {project.roomType} · {project.selectedStyle}
                        </span>
                        <span>{formattedDate}</span>
                      </div>
                      <h3 className="font-heading text-base font-bold text-[#30352F] mt-1">
                        {project.title}
                      </h3>
                      <p className="text-xs text-[#5E6158] mt-1">{project.budget}</p>
                    </div>

                    <div className="pt-3 border-t border-[#E2DDD4] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleViewProject(project)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B78362] hover:text-[#9E6D4E]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View Details
                      </button>

                      <div className="flex items-center gap-1">
                        <Tooltip label={project.favorite ? 'Unfavorite' : 'Favorite'}>
                          <button
                            type="button"
                            onClick={() => handleToggleFavorite(project)}
                            aria-label="Toggle favorite"
                            className="p-1.5 rounded-md hover:bg-[#EDEAE2]"
                          >
                            <Heart
                              className={`w-4 h-4 ${
                                project.favorite
                                  ? 'fill-[#B78362] text-[#B78362]'
                                  : 'text-[#5E6158]'
                              }`}
                            />
                          </button>
                        </Tooltip>
                        <Tooltip label="Rename">
                          <button
                            type="button"
                            onClick={() => handleOpenRename(project)}
                            aria-label="Rename project"
                            className="p-1.5 rounded-md text-[#5E6158] hover:text-[#30352F] hover:bg-[#EDEAE2]"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </Tooltip>
                        <Tooltip label="Download">
                          <button
                            type="button"
                            onClick={() => handleDownloadImage(project)}
                            aria-label="Download image"
                            className="p-1.5 rounded-md text-[#5E6158] hover:text-[#30352F] hover:bg-[#EDEAE2]"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </Tooltip>
                        <Tooltip label="Delete">
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(project)}
                            aria-label="Delete project"
                            className="p-1.5 rounded-md text-[#5E6158] hover:text-[#B3503C] hover:bg-[#FBF3EE]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </Tooltip>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] divide-y divide-[#E2DDD4]">
            {filteredProjects.map((project) => {
              const formattedDate = new Date(project.createdAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
              return (
                <div
                  key={project.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleViewProject(project)}
                      className="shrink-0"
                    >
                      <SkeletonImage
                        src={project.generatedImageUrl}
                        alt={project.title}
                        wrapperClassName="w-24 h-16 rounded-lg border border-[#E2DDD4]"
                        className="w-full h-full object-cover"
                      />
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleViewProject(project)}
                          className="font-heading text-sm font-bold text-[#30352F] hover:text-[#B78362] truncate"
                        >
                          {project.title}
                        </button>
                        <ProvenanceBadge
                          variant={project.isSample ? 'sample' : 'ai'}
                          label={project.isSample ? 'Sample' : 'Saved'}
                        />
                      </div>
                      <p className="text-xs text-[#5E6158] mt-1">
                        {project.roomType} · {project.selectedStyle} · {project.budget} · {formattedDate}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleViewProject(project)}
                      className="px-3 py-1.5 rounded-lg bg-[#F7F5F0] border border-[#E2DDD4] text-xs font-semibold text-[#30352F] hover:bg-[#EDEAE2]"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleFavorite(project)}
                      aria-label="Toggle favorite"
                      className="p-2 rounded-lg hover:bg-[#EDEAE2]"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          project.favorite ? 'fill-[#B78362] text-[#B78362]' : 'text-[#5E6158]'
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenRename(project)}
                      aria-label="Rename project"
                      className="p-2 rounded-lg text-[#5E6158] hover:bg-[#EDEAE2]"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(project)}
                      aria-label="Delete project"
                      className="p-2 rounded-lg text-[#5E6158] hover:text-[#B3503C] hover:bg-[#FBF3EE]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Rename Modal */}
      <Modal
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Rename Project"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleConfirmRename} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="rename-input" className="block text-xs font-semibold text-[#30352F]">
              Project Name
            </label>
            <input
              id="rename-input"
              type="text"
              value={renameInput}
              onChange={(e) => setRenameInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm text-[#30352F]"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setRenameTarget(null)}
              className="px-4 py-2 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-xs font-semibold hover:bg-[#8D5A3B]"
            >
              Save Name
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            try {
              await deleteProject(deleteTarget.id);
              showToast(`Deleted "${deleteTarget.title}".`, 'info');
            } catch (err) {
              showToast(err.message || 'Could not delete project.', 'error');
            }
          }
        }}
        title="Delete Project?"
        description={`Are you sure you want to remove "${deleteTarget?.title}" from your projects gallery? This action cannot be undone.`}
        confirmLabel="Delete Project"
        destructive
      />
    </AppShell>
  );
}
