import React from 'react';
import { Goal } from '../../db/schema';
import { formatDistanceToNow } from 'date-fns';
import { tr, enUS, de, fr, es, it, pt, ru, ja, zhCN, ar } from 'date-fns/locale';
import { Haptics } from '../../utils/haptics';
import { t, getLocale } from '../../locales';
import { Clock, Compass, Award, MessageSquare, ChevronRight, AlertTriangle, Target } from 'lucide-react';
import { useGoalStore } from '../../store/useGoalStore';

const DATE_FNS_LOCALES: Record<string, any> = {
  tr,
  en: enUS,
  de,
  fr,
  es,
  it,
  pt,
  ru,
  ja,
  zh: zhCN,
  ar,
};

const stripHtml = (html?: string): string => {
  if (!html) return '';
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

interface GoalCardProps {
  goal: Goal;
  onClick: () => void;
}

export const GoalCard: React.FC<GoalCardProps> = React.memo(({ goal, onClick }) => {
  const isCompleted = goal.status === 'completed';
  const { goalLogs } = useGoalStore();
  const logs = goalLogs[goal.id] || [];
  const logsCount = logs.length;
  const latestLog = logsCount > 0 ? logs[logsCount - 1] : null;
  const latestPreview = latestLog ? stripHtml(latestLog.content) : '';
  const latestThumb = [...logs].reverse().find((l) => l.image_uri)?.image_uri || null;

  const endDateObj = goal.is_timed && goal.end_date ? new Date(goal.end_date) : null;
  const isOverdue = !isCompleted && !!endDateObj && endDateObj.getTime() < Date.now();
  const dateLocale = DATE_FNS_LOCALES[getLocale()] || tr;

  return (
    <div
      onClick={() => {
        Haptics.impactAsync('light');
        onClick();
      }}
      className={`relative rounded-2xl border p-3.5 cursor-pointer transition-all active:scale-[0.985] group shadow-[0_4px_12px_rgba(44,30,22,0.12),inset_0_1px_0_rgba(255,255,255,0.45)] hover:shadow-[0_6px_16px_rgba(44,30,22,0.18)] will-change-transform ${
        isCompleted
          ? 'bg-gradient-to-br from-[#EFE6D4] to-[#E2D4B8] border-[#8B5A2B]/35 opacity-85'
          : isOverdue
            ? 'bg-gradient-to-br from-[#FCECE8] via-[#F7DFD8] to-[#EFCEC5] border-red-700/45'
            : 'bg-gradient-to-br from-[#FAF3E3] via-[#F2E5CA] to-[#E8D5B2] border-[#8B5A2B]/45 hover:border-[#8C3123]/60'
      }`}
      style={{ transform: 'translateZ(0)' }}
    >
      <div className="flex items-center gap-3">
        {/* Left Medallion Emblem */}
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border shadow-sm ${
            isCompleted
              ? 'bg-gradient-to-br from-[#5a3518] to-[#2c1608] border-[#d4a34b]/60 text-[#f4d093]'
              : isOverdue
                ? 'bg-gradient-to-br from-red-700 to-red-900 border-red-400/50 text-white'
                : goal.is_timed
                  ? 'bg-gradient-to-br from-[#8C3123] to-[#52180f] border-[#d4a34b]/50 text-[#f4d093]'
                  : 'bg-gradient-to-br from-[#3B2818] to-[#1e1209] border-[#b88a44]/50 text-[#f4d093]'
          }`}
        >
          {isCompleted ? (
            <Award size={20} />
          ) : isOverdue ? (
            <AlertTriangle size={20} />
          ) : goal.is_timed ? (
            <Clock size={20} />
          ) : (
            <Target size={20} />
          )}
        </div>

        {/* Center Info */}
        <div className="flex-1 min-w-0">
          {/* Title */}
          <h3
            className={`font-crest font-bold text-sm sm:text-base leading-snug break-words ${
              isCompleted ? 'text-[#6e523a] line-through decoration-[#8C3123]/80' : 'text-[#24150c]'
            }`}
          >
            {goal.title}
          </h3>

          {/* Latest Log Preview (if any) */}
          {latestPreview && (
            <p className="text-xs text-[#6B4E35] truncate mt-0.5">
              {latestPreview}
            </p>
          )}

          {/* Bottom Meta Pills */}
          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                isCompleted
                  ? 'bg-[#3B2818] text-[#f4d093]'
                  : isOverdue
                    ? 'bg-red-700 text-white'
                    : goal.is_timed
                      ? 'bg-[#8C3123]/15 text-[#8C3123] border border-[#8C3123]/30'
                      : 'bg-[#3B2818]/10 text-[#4A2D18] border border-[#8B5A2B]/25'
              }`}
            >
              {isCompleted ? (
                <Award size={11} />
              ) : isOverdue ? (
                <AlertTriangle size={11} />
              ) : goal.is_timed ? (
                <Clock size={11} />
              ) : (
                <Compass size={11} />
              )}
              <span className="truncate max-w-[165px]">
                {isCompleted
                  ? t('goals.completedStatus')
                  : endDateObj
                    ? `${isOverdue ? t('goals.overduePrefix') : t('goals.duePrefix')} ${formatDistanceToNow(endDateObj, { addSuffix: true, locale: dateLocale })}`
                    : t('goals.untimed')}
              </span>
            </span>

            {goal.priority === 'high' && !isCompleted && (
              <span className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-700/15 text-red-800 border border-red-700/30 uppercase tracking-wider">
                ! {t('goals.priorityHigh')}
              </span>
            )}

            {goal.category && (
              <span className="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#3B2818]/8 text-[#5A381E] border border-[#8B5A2B]/25 uppercase tracking-wider">
                {goal.category === 'health'
                  ? t('goals.catHealth')
                  : goal.category === 'career'
                    ? t('goals.catCareer')
                    : goal.category === 'finance'
                      ? t('goals.catFinance')
                      : goal.category === 'learning'
                        ? t('goals.catLearning')
                        : t('goals.catPersonal')}
              </span>
            )}

            {logsCount > 0 && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#4A2D18] bg-[#DFC9A1]/80 border border-[#8B5A2B]/35 px-2 py-0.5 rounded-full font-mono">
                <MessageSquare size={10} /> {logsCount}
              </span>
            )}
          </div>
        </div>

        {/* Optional Latest Photo Thumbnail + Chevron */}
        <div className="flex items-center gap-2 shrink-0">
          {latestThumb && (
            <img
              src={latestThumb}
              alt=""
              className="w-10 h-10 rounded-lg object-cover border border-[#8B5A2B]/40 shadow-xs"
            />
          )}
          <div className="w-7 h-7 rounded-full bg-[#3B2818]/10 group-hover:bg-[#8C3123]/15 flex items-center justify-center text-[#7A5C43] group-hover:text-[#8C3123] group-hover:translate-x-0.5 transition-all">
            <ChevronRight size={16} />
          </div>
        </div>
      </div>
    </div>
  );
});
