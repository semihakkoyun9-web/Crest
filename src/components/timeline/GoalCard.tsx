import React from 'react';
import { Goal } from '../../db/schema';
import { formatDistanceToNow } from 'date-fns';
import { Haptics } from '../../utils/haptics';
import { t } from '../../locales';
import { Clock, Compass, Award, MessageSquare, ChevronRight } from 'lucide-react';
import { useGoalStore } from '../../store/useGoalStore';

interface GoalCardProps {
  goal: Goal;
  onClick: () => void;
}

export const GoalCard: React.FC<GoalCardProps> = React.memo(({ goal, onClick }) => {
  const isCompleted = goal.status === 'completed';
  const { goalLogs } = useGoalStore();
  const logsCount = goalLogs[goal.id]?.length || 0;

  return (
    <div 
      onClick={() => {
        Haptics.impactAsync('light');
        onClick();
      }}
      className={`relative pl-4 pr-3 py-3.5 bg-[#FAF4E6]/90 hover:bg-[#FAF4E6] rounded-xl border border-[#8B5A2B]/30 cursor-pointer transition-all active:scale-[0.98] group mb-3 shadow-[0_2px_8px_rgba(0,0,0,0.06)] hover:shadow-md will-change-transform ${isCompleted ? 'opacity-70 bg-[#EFEBE1]/80' : ''}`}
      style={{ transform: 'translateZ(0)' }}
    >
      {/* Left Accent Stripe */}
      <div className={`absolute left-0 top-2 bottom-2 w-1.5 rounded-r transition-colors ${isCompleted ? 'bg-[#5a3518]' : 'bg-[#8C3123]'}`}></div>
      
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          {/* Status Badge & Time */}
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider font-sans ${isCompleted ? 'bg-[#3B2818] text-[#f4d093]' : goal.is_timed ? 'bg-[#8C3123]/20 text-[#8C3123] border border-[#8C3123]/40' : 'bg-[#5A381E]/15 text-[#4A2D18] border border-[#5A381E]/30'}`}>
              {isCompleted ? <Award size={13} className="text-[#f4d093]" /> : goal.is_timed ? <Clock size={13} className="text-[#8C3123]" /> : <Compass size={13} className="text-[#4A2D18]" />}
              {isCompleted ? t('goals.completedStatus') : goal.is_timed && goal.end_date ? `${t('goals.duePrefix')} ${formatDistanceToNow(new Date(goal.end_date), { addSuffix: true })}` : t('goals.untimed')}
            </span>

            {logsCount > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4A2D18] bg-[#E0CDA9] border border-[#8B5A2B]/40 px-2 py-0.5 rounded-md font-mono">
                <MessageSquare size={12} /> {logsCount}
              </span>
            )}
          </div>
          
          {/* Goal Title */}
          <h3 className={`text-xl md:text-2xl font-handwriting font-bold tracking-wide transition-colors break-words mt-1 ${isCompleted ? 'text-[#7A5C43] line-through decoration-[#8C3123]' : 'text-[#1F1209]'}`}>
            {goal.title}
          </h3>
        </div>

        {/* Action Arrow */}
        <div className="p-1.5 rounded-full text-[#8B5A2B] group-hover:text-[#8C3123] group-hover:translate-x-0.5 transition-all shrink-0 mt-1">
          <ChevronRight size={20} />
        </div>
      </div>
    </div>
  );
});
