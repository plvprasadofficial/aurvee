import React from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import NotFound from '../NotFound/NotFound';
import './Blog.css';

export default function BlogPost() {
  const { id } = useParams();
  const { blogPosts } = useAuth();
  const post = blogPosts.find((item) => String(item.id) === id);
  if (!post) return <NotFound />;

  const sections = Array.isArray(post.sections) ? post.sections : [];
  let splitSectionIndex = 0;
  return <main className="blog-article-page">
    <div className="blog-article-topline"><Link to="/blog" className="blog-article-back"><ArrowLeft size={16} /> Back to journal</Link><span className="eyebrow">AURVEE JOURNAL</span></div>
    <article>
      <header className="blog-article-header">
        {post.date && <span className="blog-post-date">{post.date}</span>}
        <h1>{post.title}</h1>
        {post.image && <img className="blog-article-hero-image" src={post.image} alt={post.title} />}
      </header>
      {post.description && <div className="blog-article-introduction"><p>{post.description}</p></div>}
      {sections.map((section, index) => {
        const hasImage = Boolean(section.image);
        const hasText = Boolean(section.description?.trim());
        if (!hasImage && !hasText) return null;
        const imageOnRight = hasImage && hasText && splitSectionIndex++ % 2 === 1;
        return <section className={`blog-article-section ${hasImage && hasText ? 'blog-article-section-split' : hasImage ? 'blog-article-section-image-only' : 'blog-article-section-text-only'} ${imageOnRight ? 'blog-article-image-right' : 'blog-article-image-left'}`} key={section.id || `${index}-${section.image || ''}`}>
          {hasImage && <img src={section.image} alt="" loading="lazy" />}
          {hasText && <div className="blog-article-section-copy"><p>{section.description}</p></div>}
        </section>;
      })}
      {post.link && <div className="blog-article-external-link"><a href={post.link} target="_blank" rel="noopener noreferrer">Continue reading <ArrowUpRight size={17} /></a></div>}
    </article>
    <div className="blog-article-bottom"><Link to="/blog" className="blog-article-back"><ArrowLeft size={16} /> All stories</Link></div>
  </main>;
}
