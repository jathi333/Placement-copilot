import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyToClipboard } from '../../lib/utils';

interface CopyButtonProps {
  text: string;
  label?: string;
  size?: 'xs' | 'sm';
  className?: string;
  onCopied?: () => void;
}

export const CopyButton: React.FC<CopyButtonProps> = ({
  text,
  label,
  size = 'xs',
  className = '',
  onCopied,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopied(true);
      onCopied?.();
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? 'Copied!' : 'Copy to clipboard'}
      className={`inline-flex items-center gap-1 rounded-lg border font-medium transition-all duration-150 ${
        size === 'xs' ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]'
      } ${
        copied
          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
          : 'border-purple-200/80 bg-white/80 text-slate-600 hover:border-purple-400 hover:text-purple-700 dark:border-obsidian-600 dark:bg-obsidian-800/80 dark:text-slate-300 dark:hover:border-purple-500/60 dark:hover:text-purple-300'
      } ${className}`}
    >
      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      {label !== undefined && <span>{copied ? 'Copied' : label}</span>}
    </button>
  );
};
