import React from 'react';
import { ArrowLeft, ArrowUpRight, RotateCw } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import './Blog.css';

function BlogPostCard({ post }) {
  const [isFlipped, setIsFlipped] = React.useState(false);
  const [isHovered, setIsHovered] = React.useState(false);
  const flipped = isFlipped || isHovered;
  return <article className={`blog-post-card ${flipped ? 'blog-post-card-flipped' : ''}`} onPointerEnter={(event) => { if (event.pointerType === 'mouse') setIsHovered(true); }} onPointerLeave={(event) => { if (event.pointerType === 'mouse') setIsHovered(false); }}>
    <div className="blog-post-inner">
      <section className="blog-post-face blog-post-front" aria-hidden={flipped} inert={flipped}>
        {post.image && <img src={post.image} alt="" className="blog-post-image" loading="lazy" />}
        <div className="blog-post-copy">
          {post.date && <span className="blog-post-date">{post.date}</span>}
          <h2>{post.title}</h2>
          <button type="button" className="blog-post-turn" aria-expanded={flipped} onClick={() => setIsFlipped(true)}>Read description <RotateCw size={15} /></button>
        </div>
      </section>
      <section className="blog-post-face blog-post-back" aria-hidden={!flipped} inert={!flipped}>
        <div className="blog-post-copy">
          {post.date && <span className="blog-post-date">{post.date}</span>}
          <h2>{post.title}</h2>
          <p>{post.description}</p>
          {post.link && <a href={post.link} target="_blank" rel="noopener noreferrer" className="blog-post-link">Read more <ArrowUpRight size={16} aria-hidden="true" /></a>}
          <button type="button" className="blog-post-turn blog-post-return" aria-expanded={flipped} onClick={() => setIsFlipped(false)}><ArrowLeft size={15} /> Back to story</button>
        </div>
      </section>
    </div>
  </article>;
}

export default function Blog() {
  const { blogPosts } = useAuth();
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(() => typeof window === 'undefined' || window.innerWidth > 1050 ? 8 : window.innerWidth > 760 ? 6 : window.innerWidth > 600 ? 4 : 2);
  const pageCount = Math.ceil(blogPosts.length / pageSize);
  const pagePosts = blogPosts.slice((page - 1) * pageSize, page * pageSize);
  React.useEffect(() => {
    const updatePageSize = () => setPageSize(window.innerWidth > 1050 ? 8 : window.innerWidth > 760 ? 6 : window.innerWidth > 600 ? 4 : 2);
    window.addEventListener('resize', updatePageSize);
    return () => window.removeEventListener('resize', updatePageSize);
  }, []);
  React.useEffect(() => setPage(1), [pageSize]);
  return <main className="blog-page">
    <header className="blog-heading">
      <div className="blog-heading-title"><span className="eyebrow">AURVEE JOURNAL</span><h1>Stories <span className="editorial-italic">& ideas.</span></h1></div>
      <p>Ideas, people, and work shaping the creative world around us.</p>
    </header>
    <section className="blog-list-section" aria-label="Latest stories">
      <div className="blog-grid">
        {pagePosts.map((post) => <BlogPostCard post={post} key={post.id} />)}
        {blogPosts.length === 0 && <p className="blog-empty">New stories are on the way.</p>}
      </div>
      {pageCount > 1 && <nav className="blog-pagination" aria-label="Blog pages">
        <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1}>Previous</button>
        <span aria-live="polite">Page {page} of {pageCount}</span>
        <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page === pageCount}>Next</button>
      </nav>}
    </section>
  </main>;
}
