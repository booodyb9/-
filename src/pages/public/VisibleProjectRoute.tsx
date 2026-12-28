import React from 'react';
import { useParams } from 'react-router-dom';
import { useContent } from '../../contexts/ContentContext';
import { safeParseJson } from '../../lib/safeJson';
import { mergePortfolioList, normalizeSlug } from '../../data/seoCatalog';
import ProjectDetails from './ProjectDetails';
import NotFound from './NotFound';

export default function VisibleProjectRoute() {
  const { slug } = useParams();
  const { getContent, loading } = useContent();
  const content = getContent('premium_portfolio_projects');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#c39a3b] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const cmsProjects = safeParseJson<any[]>(content?.body, []);
  const projects = mergePortfolioList(Array.isArray(cmsProjects) ? cmsProjects : []);
  const decoded = decodeURIComponent(slug || '').trim();
  const targetNorm = normalizeSlug(decoded);

  const project = projects.find(
    (item: any) =>
      !item.isHidden &&
      (item.slug === decoded ||
        item.legacySlug === decoded ||
        item.id === decoded ||
        normalizeSlug(item.slug || '') === targetNorm ||
        normalizeSlug(item.legacySlug || '') === targetNorm ||
        normalizeSlug(item.title || '') === targetNorm)
  );

  if (!project) return <NotFound />;

  return <ProjectDetails />;
}
