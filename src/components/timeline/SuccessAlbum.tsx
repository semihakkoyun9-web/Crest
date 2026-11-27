import React from 'react';
import { useGoalStore } from '../../store/useGoalStore';
import { Goal } from '../../db/schema';
import { Image as ImageIcon, Award, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { t } from '../../locales';
import { getFontFamilyCSS } from '../../constants/typography';
import { askConfirm } from '../../store/useFeedbackStore';

interface SuccessAlbumProps {
  goal: Goal;
}

export const SuccessAlbum: React.FC<SuccessAlbumProps> = ({ goal }) => {
  const { goalLogs, deleteGoalLog } = useGoalStore();
  const logs = goalLogs[goal.id] || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-center gap-2 border-b border-[#b88a44]/30 pb-3">
        <Award className="text-[#f4d093]" size={24} />
        <h3 className="font-crest text-xl text-[#f4d093] uppercase tracking-widest text-center">
          {t('goals.successAlbum')}
        </h3>
      </div>
      
      <div className="space-y-4">
        {logs.map((log) => (
          <div key={log.id} className="bg-[#EFEBE1] rounded-xl border border-[#D4C5B3] overflow-hidden shadow-md">
            {log.image_uri && (
              <img 
                src={log.image_uri} 
                alt="Goal progress" 
                className="w-full h-48 object-cover border-b border-[#D4C5B3]"
              />
            )}
            <div className="p-4">
              <div 
                className="text-[#2C1E16] whitespace-pre-wrap leading-relaxed"
                style={{
                  fontFamily: getFontFamilyCSS(log.font_family),
                  fontSize: `${log.font_size || 20}px`,
                  fontWeight: log.is_bold ? 'bold' : 'normal',
                  fontStyle: log.is_italic ? 'italic' : 'normal',
                }}
                dangerouslySetInnerHTML={{ __html: log.content }}
              />
              <div className="flex justify-between items-center mt-3 pt-2 border-t border-[#D4C5B3]/60">
                <span className="text-[#7A5C43] text-xs font-mono font-bold">
                  {new Date(log.created_at).toLocaleString()}
                </span>
                <button 
                  onClick={async () => {
                    const ok = await askConfirm({
                      title: t('goals.deleteLog'),
                      message: t('goals.deleteLogConfirm'),
                      confirmLabel: t('app.delete'),
                      danger: true,
                    });
                    if (ok) {
                      deleteGoalLog(goal.id, log.id);
                    }
                  }} 
                  className="text-[#8C3123] hover:text-red-700 p-1 cursor-pointer"
                  title={t('goals.deleteLog')}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}
        {logs.length === 0 && (
          <div className="text-center py-8 text-[#f4d093]/70">
            <ImageIcon size={48} className="mx-auto mb-3 opacity-30 text-[#f4d093]" />
            <p className="font-crest text-sm tracking-wider">{t('goals.noAlbumLogs')}</p>
          </div>
        )}
      </div>
    </div>
  );
};
