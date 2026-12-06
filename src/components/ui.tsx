import { AnimatePresence, motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '../lib/ui';
import { useBattleStore } from '../store/battleStore';

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative flex h-9 w-9 items-center justify-center">
        <div className="absolute inset-0 rotate-45 rounded-lg bg-gradient-to-br from-arcane-400 to-soul-500 opacity-80 blur-[1px]" />
        <div className="absolute inset-[3px] rotate-45 rounded-md border border-abyss-950 bg-abyss-950" />
        <span className="relative font-display text-sm font-extrabold text-aurum-300">SB</span>
      </div>
      {!compact && (
        <div className="leading-none">
          <p className="font-display text-lg font-bold tracking-[0.22em] text-white">SOULBOUND</p>
          <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.3em] text-arcane-300">
            Tactical Card Arena
          </p>
        </div>
      )}
    </div>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  desc,
  right,
}: {
  eyebrow?: string;
  title: string;
  desc?: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.28em] text-aurum-400">{eyebrow}</p>}
        <h1 className="font-display text-2xl font-bold tracking-wide text-white sm:text-3xl">{title}</h1>
        {desc && <p className="mt-1.5 max-w-2xl text-sm text-slate-400">{desc}</p>}
      </div>
      {right}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = 'max-w-lg',
  closable = true,
}: {
  open: boolean;
  onClose?: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
  closable?: boolean;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-abyss-950/80 backdrop-blur-sm" onClick={closable ? onClose : undefined} />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className={cn('panel-strong relative z-10 w-full overflow-hidden shadow-2xl', width)}
          >
            <div className="border-b border-white/10 bg-gradient-to-r from-arcane-500/15 via-transparent to-soul-500/10 px-5 py-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  {title && <h2 className="font-display text-lg font-bold tracking-wide text-white">{title}</h2>}
                  {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
                </div>
                {closable && onClose && (
                  <button className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white" onClick={onClose}>
                    ✕
                  </button>
                )}
              </div>
            </div>
            <div className="max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div>
            {footer && <div className="flex justify-end gap-2 border-t border-white/10 px-5 py-3">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function BattleToast() {
  const toast = useBattleStore((s) => s.toast);
  const dismiss = useBattleStore((s) => s.dismissToast);
  return (
    <AnimatePresence>
      {toast && (
        <motion.button
          key={toast.id}
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12 }}
          onClick={dismiss}
          className={cn(
            'fixed bottom-6 left-1/2 z-[80] -translate-x-1/2 rounded-xl border px-4 py-2.5 text-sm font-semibold shadow-2xl backdrop-blur-xl',
            toast.kind === 'error'
              ? 'border-rose-400/40 bg-rose-950/90 text-rose-100'
              : toast.kind === 'success'
                ? 'border-emerald-400/40 bg-emerald-950/90 text-emerald-100'
                : 'border-arcane-400/40 bg-abyss-900/95 text-slate-100',
          )}
        >
          {toast.msg}
        </motion.button>
      )}
    </AnimatePresence>
  );
}

export function EmptyState({ icon, title, desc, action }: { icon?: string; title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="panel flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <div className="text-3xl opacity-70">{icon ?? '✦'}</div>
      <p className="font-display text-base font-semibold text-white">{title}</p>
      {desc && <p className="max-w-md text-sm text-slate-400">{desc}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Progress({ value, max, className, barClass }: { value: number; max: number; className?: string; barClass?: string }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className={cn('stat-bar', className)}>
      <motion.div
        className={cn('h-full rounded-full bg-gradient-to-r', barClass ?? 'from-soul-500 to-arcane-400')}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.4 }}
      />
    </div>
  );
}
