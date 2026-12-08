import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import './Blog.css';

function BlogPostCard({ post }) {
  return <Link to={`/blog/${encodeURIComponent(post.id)}`} className="blog-post-card" aria-label={`View blog: ${post.title}`}>
    {post.image ? <img src={post.image} alt="" className="blog-post-image" loading="lazy" /> : <div className="blog-post-image blog-post-image-empty" aria-hidden="true" />}
    <div className="blog-post-copy">
      {post.date && <span className="blog-post-date">{post.date}</span>}
      <h2>{post.title}</h2>
      <p>{post.description || ''}</p>
      <span className="blog-post-link">View blog <ArrowUpRight size={16} aria-hidden="true" /></span>
    </div>
  </Link>;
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
