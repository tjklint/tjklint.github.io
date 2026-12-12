import React, { useEffect, useState } from 'react';
import { FaGithub, FaGlobe, FaDownload, FaStar } from 'react-icons/fa';

const SITE = 'https://tjklint.com/jellyfin-doomsday';
const REPO = 'tjklint/jellyfin-doomsday';

interface SpotlightProject {
  title: string;
  description: string;
  tags: string[];
  links: {
    github: string;
    demo: string | null;
  };
}

interface Numbers {
  downloads: number;
  stars: number;
  franchises: number;
  titles: number;
  version: string | null;
}

// Shown until the live numbers load, and kept if a request fails.
const FALLBACK: Numbers = {
  downloads: 7000,
  stars: 59,
  franchises: 17,
  titles: 268,
  version: null,
};

interface Release {
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
  assets: { download_count: number }[];
}

const getJson = async <T,>(url: string): Promise<T> => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url}: ${response.status}`);
  }
  return response.json();
};

// Franchise and title counts come from the Doomsday site's stats.json;
// downloads, stars and the latest version come from GitHub.
const useNumbers = (): Numbers => {
  const [numbers, setNumbers] = useState<Numbers>(FALLBACK);

  useEffect(() => {
    let live = true;
    const merge = (patch: Partial<Numbers>) => {
      if (live) {
        setNumbers(current => ({ ...current, ...patch }));
      }
    };

    getJson<{ franchises: number; titles: number }>(`${SITE}/stats.json`)
      .then(({ franchises, titles }) => merge({ franchises, titles }))
      .catch(() => undefined);

    getJson<{ stargazers_count: number }>(`https://api.github.com/repos/${REPO}`)
      .then(({ stargazers_count }) => merge({ stars: stargazers_count }))
      .catch(() => undefined);

    getJson<Release[]>(`https://api.github.com/repos/${REPO}/releases?per_page=100`)
      .then(releases => {
        const downloads = releases
          .flatMap(release => release.assets)
          .reduce((sum, asset) => sum + asset.download_count, 0);
        const latest = releases.find(release => !release.draft && !release.prerelease);
        merge({ downloads, version: latest ? latest.tag_name : null });
      })
      .catch(() => undefined);

    return () => {
      live = false;
    };
  }, []);

  return numbers;
};

const format = (value: number) => value.toLocaleString('en-US');

const Spotlight: React.FC<{ project: SpotlightProject }> = ({ project }) => {
  const numbers = useNumbers();

  const stats = [
    { value: format(numbers.downloads), label: 'total downloads', icon: <FaDownload /> },
    { value: format(numbers.franchises), label: 'franchises' },
    { value: format(numbers.titles), label: 'films & series' },
    { value: format(numbers.stars), label: 'GitHub stars', icon: <FaStar /> },
  ];

  return (
    <article className="spotlight-project">
      <div className="spotlight-copy">
        <p className="spotlight-kicker">
          Featured · Jellyfin plugin
          {numbers.version && <span className="spotlight-version">{numbers.version}</span>}
        </p>
        <h3 className="spotlight-title">{project.title}</h3>
        <p className="spotlight-description">{project.description}</p>

        <ul className="spotlight-stats">
          {stats.map(stat => (
            <li key={stat.label}>
              <b>
                {stat.icon}
                {stat.value}
              </b>
              <span>{stat.label}</span>
            </li>
          ))}
        </ul>

        <div className="project-tags">
          {project.tags.map(tag => (
            <span key={tag} className="tag">{tag}</span>
          ))}
        </div>

        <div className="spotlight-links">
          {project.links.demo && (
            <a className="primary" href={project.links.demo} target="_blank" rel="noopener noreferrer">
              <FaGlobe /> Browse the watch orders
            </a>
          )}
          <a href={project.links.github} target="_blank" rel="noopener noreferrer">
            <FaGithub /> See on GitHub
          </a>
        </div>
      </div>

      <a
        className="spotlight-screen"
        href={project.links.demo || project.links.github}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${project.title} demo`}
      >
        <video
          src={`${SITE}/media/demo.mp4`}
          poster={`${SITE}/media/demo.jpg`}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
        />
      </a>
    </article>
  );
};

export default Spotlight;
