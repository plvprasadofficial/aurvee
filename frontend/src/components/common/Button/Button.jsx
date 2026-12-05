import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import './Button.css';

export default function Button({
  children,
  to,
  href,
  onClick,
  variant = 'primary', // 'primary' | 'secondary' | 'outline' | 'text'
  size = 'md',        // 'sm' | 'md' | 'lg'
  icon = true,
  className = '',
  disabled = false,
  type = 'button',
  ...rest
}) {
  const buttonClasses = `btn btn-${variant} btn-${size} ${className}`;

  const content = (
    <>
      <span className="btn-label">{children}</span>
      {icon && <ArrowUpRight className="btn-icon" size={size === 'sm' ? 14 : size === 'lg' ? 20 : 16} />}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={buttonClasses} {...rest}>
        {content}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={buttonClasses} target="_blank" rel="noopener noreferrer" {...rest}>
        {content}
      </a>
    );
  }

  return (
    <button
      type={type}
      className={buttonClasses}
      onClick={onClick}
      disabled={disabled}
      {...rest}
    >
      {content}
    </button>
  );
}
