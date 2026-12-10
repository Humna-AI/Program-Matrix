import React, { useState, useMemo } from 'react';
import {
  Layers,
  Folder,
  Plus,
  X,
  Pencil,
  Trash2,
  ExternalLink,
  AlignLeft,
  BarChart3,
  Search,
  Eye,
} from 'lucide-react';
import LinkifiedText from './LinkifiedText';

export default function ProgramDetailModal({
  program,
  projects,
  user,
  onClose,
  onCreateProject,
  onEditProject,
  onDeleteProject,
  onOpenProject,
  onAssignActivity,
  onEditProgram,
}) {
  const [projectSearch, setProjectSearch] = useState('');

  const filteredProjects = useMemo(() => {
    if (!projectSearch.trim()) return projects;
    const q = projectSearch.toLowerCase().trim();
    return projects.filter(
      (p) =>
        (p.title && p.title.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q))
    );
  }, [projects, projectSearch]);

  if (!program) return null;

  const canManageProgram =
    (user.role === 'admin' && program.createdBy?.role === 'admin') ||
    (user.role === 'manager' && program.createdBy?.id === user.id);

  const canCreateProject =
    user.role === 'admin' || user.role === 'manager' || user.role === 'executive';

  const normalizeUrl = (url) =>
    url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-5xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-950/60 shrink-0">
          <div className="flex items-start gap-3.5">
            <div className="h-11 w-11 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0 mt-0.5">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  Active Program
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-white font-outfit tracking-tight">
                  {program.title}
                </h3>
                {program.link && (
                  <a
                    href={normalizeUrl(program.link)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 transition shadow-sm"
                    title="Open Program Document"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Program Document</span>
                  </a>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-2 flex-wrap">
                <span>
                  Created by <strong className="text-slate-200">{program.createdBy?.name || 'Admin'}</strong>
                </span>
                <span>•</span>
                <span>
                  Active Projects: <strong className="text-indigo-300">{projects.length}</strong>
                </span>
                <span>•</span>
                <span>
                  Activities: <strong className="text-emerald-300">{program.metrics?.totalTasks || 0}</strong>
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-center">
            {canCreateProject && (
              <button
                onClick={() => onCreateProject(program)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white px-3.5 py-2 text-xs sm:text-sm font-semibold transition shadow-lg shadow-indigo-600/20 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>New Project</span>
              </button>
            )}

            {canManageProgram && (
              <button
                onClick={() => onEditProgram(program)}
                title="Edit Program Details"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 px-3 py-2 text-xs font-medium transition cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5 text-indigo-400" />
                <span className="hidden sm:inline">Edit</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              title="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Program Overview Card */}
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm">
            {program.description && (
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <AlignLeft className="h-3.5 w-3.5 text-indigo-400" />
                  Program Description & Objectives
                </span>
                <div className="text-sm text-slate-200 leading-relaxed bg-slate-900/80 p-4 rounded-xl border border-slate-800/90 border-l-4 border-l-indigo-500 shadow-inner">
                  <LinkifiedText text={program.description} />
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-2">
                <span className="flex items-center gap-1.5">
                  <BarChart3 className="h-4 w-4 text-indigo-400" />
                  Program Completion Health
                </span>
                <span className="text-indigo-400 font-bold font-outfit text-sm">
                  {program.metrics?.progress || 0}%
                </span>
              </div>
              <div className="w-full bg-slate-850 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-indigo-500 via-indigo-400 to-emerald-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${program.metrics?.progress || 0}%` }}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 pt-3 border-t border-slate-850">
                <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-2.5 text-center">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Active Projects</span>
                  <span className="text-lg font-bold text-white font-outfit">{projects.length}</span>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-2.5 text-center">
                  <span className="text-[10px] uppercase font-bold text-indigo-400 block">Total Activities</span>
                  <span className="text-lg font-bold text-indigo-400 font-outfit">
                    {program.metrics?.totalTasks || 0}
                  </span>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-2.5 text-center">
                  <span className="text-[10px] uppercase font-bold text-emerald-400 block">Completed</span>
                  <span className="text-lg font-bold text-emerald-400 font-outfit">
                    {program.metrics?.completedTasks || 0}
                  </span>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-2.5 text-center">
                  <span className="text-[10px] uppercase font-bold text-rose-400 block">Overdue</span>
                  <span className="text-lg font-bold text-rose-400 font-outfit">
                    {program.metrics?.overdueTasks || 0}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Active Projects Section */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
              <div>
                <h4 className="text-base font-bold text-white flex items-center gap-2 font-outfit">
                  <Folder className="h-4.5 w-4.5 text-indigo-400" />
                  Active Projects
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Open a project to view or assign activities, or create a new project under {program.title}.
                </p>
              </div>

              {canCreateProject && (
                <button
                  onClick={() => onCreateProject(program)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 hover:text-white bg-indigo-600/20 hover:bg-indigo-600 border border-indigo-500/30 hover:border-indigo-500 px-3 py-1.5 rounded-xl transition shadow-xs cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create Project</span>
                </button>
              )}
            </div>

            {projects.length > 0 && (
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search active projects in this program..."
                  value={projectSearch}
                  onChange={(e) => setProjectSearch(e.target.value)}
                  className="w-full bg-slate-950/60 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition"
                />
              </div>
            )}

            {filteredProjects.length === 0 ? (
              <div className="text-center py-12 bg-slate-950/20 border border-dashed border-slate-800 rounded-xl space-y-3">
                <Folder className="mx-auto h-9 w-9 text-slate-600" />
                <p className="text-slate-400 text-sm font-medium">
                  {projects.length === 0
                    ? `No active projects have been created under ${program.title} yet.`
                    : 'No projects match your search keyword.'}
                </p>
                {canCreateProject && projects.length === 0 && (
                  <button
                    onClick={() => onCreateProject(program)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 rounded-xl transition cursor-pointer shadow-sm"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Create First Project</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                {filteredProjects.map((project) => {
                  const canManageProject =
                    (user.role === 'admin' && project.createdBy?.role === 'admin') ||
                    (user.role === 'manager' && project.createdBy?.id === user.id);

                  return (
                    <div
                      key={project.id}
                      onClick={() => onOpenProject(project)}
                      className="bg-slate-950/60 border border-slate-800/90 hover:border-indigo-500/60 hover:bg-slate-900/70 rounded-xl p-4 transition duration-200 relative group flex flex-col justify-between cursor-pointer shadow-sm"
                    >
                      {canManageProject && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteProject(project.id);
                          }}
                          title="Delete Project"
                          className="absolute top-3 right-3 text-slate-500 hover:text-rose-500 opacity-0 group-hover:opacity-100 focus:opacity-100 transition p-1.5 hover:bg-rose-500/10 rounded-lg cursor-pointer z-10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}

                      {canManageProject && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditProject(project);
                          }}
                          title="Edit Project"
                          className="absolute top-3 right-10 text-slate-500 hover:text-indigo-400 opacity-0 group-hover:opacity-100 focus:opacity-100 transition p-1.5 hover:bg-indigo-500/10 rounded-lg cursor-pointer z-10"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}

                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2 pt-5">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h5 className="font-semibold text-white text-sm font-outfit group-hover:text-indigo-300 transition">
                                {project.title}
                              </h5>
                              {project.link && (
                                <a
                                  href={normalizeUrl(project.link)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 transition"
                                >
                                  <ExternalLink className="h-2.5 w-2.5" />
                                  <span>Project Document</span>
                                </a>
                              )}
                            </div>
                            {project.description && (
                              <div className="text-slate-400 text-xs mt-1 leading-relaxed line-clamp-2">
                                <LinkifiedText text={project.description} />
                              </div>
                            )}
                          </div>
                          <span className="text-xs font-bold text-slate-300 bg-slate-800 px-2 py-0.5 rounded-md shrink-0">
                            {project.metrics.progress}%
                          </span>
                        </div>

                        <div className="w-full bg-slate-850 h-1.5 rounded-full overflow-hidden mb-2.5">
                          <div
                            className="bg-gradient-to-r from-indigo-500 to-purple-600 h-full rounded-full transition-all duration-500"
                            style={{ width: `${project.metrics.progress}%` }}
                          />
                        </div>

                        <div className="flex items-center gap-3 text-slate-500 text-xs">
                          <span>
                            Activities: <strong className="text-slate-300">{project.metrics.totalTasks}</strong>
                          </span>
                          <span>
                            Done: <strong className="text-emerald-400">{project.metrics.completedTasks}</strong>
                          </span>
                          {project.metrics.overdueTasks > 0 && (
                            <span className="text-rose-400 font-medium">
                              Overdue: {project.metrics.overdueTasks}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-850/80 mt-3 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenProject(project);
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Open & Activities ({project.metrics.totalTasks})</span>
                        </button>

                        {user.role !== 'executive' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAssignActivity(project);
                            }}
                            title="Assign activity to this project"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 hover:border-indigo-500 px-2.5 py-1 rounded-lg transition cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                            <span>Assign Activity</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-xs text-slate-400 shrink-0">
          <span className="flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-indigo-400" />
            <span>Program ID: #{program.id}</span>
          </span>
          <button
            onClick={onClose}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-1.5 rounded-xl font-medium transition cursor-pointer"
          >
            Close Program View
          </button>
        </div>
      </div>
    </div>
  );
}
