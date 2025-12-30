
import React, { useState, useEffect, useMemo } from 'react';
import { Lead } from '../types';
import { ChevronLeft, ChevronRight, Bell, Calendar as CalendarIcon, X, Clock, AlertTriangle, Hammer } from 'lucide-react';
import { Language } from '../translations';

interface CalendarViewProps {
  leads: Lead[];
  language: Language;
  t: any;
  onLeadClick: (lead: Lead) => void;
}

interface CalendarEvent {
    type: 'INST' | 'VISIT';
    label: string;
    lead: Lead;
    date: Date;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ leads, language, t, onLeadClick }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showReminders, setShowReminders] = useState(false);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 = Sun, 1 = Mon
  
  const startDay = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;

  const handlePrev = () => setCurrentDate(new Date(year, month - 1, 1));
  const handleNext = () => setCurrentDate(new Date(year, month + 1, 1));

  const weekdayNames = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(2021, 0, 4 + i); // Jan 4th 2021 was a Monday
      return new Intl.DateTimeFormat(language, { weekday: 'short' }).format(date);
  });

  const getEventsForDay = (day: number) => {
      const events: CalendarEvent[] = [];
      const checkDate = new Date(year, month, day);
      const dateStr = checkDate.toDateString();

      leads.forEach(lead => {
          if (lead.installationDate) {
              const d = new Date(lead.installationDate);
              if (d.toDateString() === dateStr) {
                  events.push({ type: 'INST', label: lead.name, lead, date: d });
              }
          }
          if (lead.visitDate) {
              const d = new Date(lead.visitDate);
              if (d.toDateString() === dateStr) {
                  events.push({ type: 'VISIT', label: lead.name, lead, date: d });
              }
          }
      });
      
      return events;
  };

  const upcomingReminders = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const reminders: CalendarEvent[] = [];
    leads.forEach(lead => {
        const datesToCheck = [
            { date: lead.installationDate, type: 'INST' as const },
            { date: lead.visitDate, type: 'VISIT' as const }
        ];

        datesToCheck.forEach(({ date, type }) => {
            if (date) {
                const d = new Date(date);
                const eventDay = new Date(d);
                eventDay.setHours(0, 0, 0, 0);

                if (eventDay.getTime() === today.getTime() || eventDay.getTime() === tomorrow.getTime()) {
                    reminders.push({ type, label: lead.name, lead, date: d });
                }
            }
        });
    });
    return reminders.sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [leads]);

  return (
    <div className="bg-[#fcfbf9] rounded-xl shadow-sm border border-beige-300 p-4 md:p-6 animate-in fade-in relative overflow-hidden">
       {/* Calendar Header */}
       <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <div className="flex items-center gap-4">
              <h2 className="text-xl md:text-2xl font-bold text-gray-800 capitalize">
                 {new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' }).format(currentDate)}
              </h2>
              <div className="flex gap-2">
                 <button onClick={handlePrev} className="p-2 hover:bg-beige-200 rounded-full text-gray-600 transition-colors"><ChevronLeft size={20}/></button>
                 <button onClick={handleNext} className="p-2 hover:bg-beige-200 rounded-full text-gray-600 transition-colors"><ChevronRight size={20}/></button>
              </div>
          </div>
          
          <div className="relative w-full sm:w-auto">
              <button 
                onClick={() => setShowReminders(!showReminders)}
                className={`w-full sm:w-auto p-3 rounded-xl transition-all relative flex items-center justify-center gap-2 font-bold text-sm
                    ${upcomingReminders.length > 0 ? 'bg-orange-50 text-brand-orange border border-brand-orange/20' : 'bg-gray-50 text-gray-400 border border-gray-100'}`}
              >
                  <Bell size={20} className={upcomingReminders.length > 0 ? 'animate-swing' : ''} />
                  {upcomingReminders.length > 0 && (
                      <span className="bg-brand-orange text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-white absolute -top-1 -right-1">
                          {upcomingReminders.length}
                      </span>
                  )}
                  {upcomingReminders.length > 0 ? t.next_follow_up : 'No alerts'}
              </button>

              {showReminders && (
                  <>
                    <div className="fixed inset-0 z-[60]" onClick={() => setShowReminders(false)}></div>
                    <div className="absolute top-full right-0 mt-3 w-[280px] sm:w-80 bg-white rounded-2xl shadow-2xl border border-beige-300 z-[70] overflow-hidden animate-in slide-in-from-top-2">
                        <div className="p-4 bg-gray-50 border-b border-beige-200 flex justify-between items-center">
                            <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Upcoming Reminders</span>
                            <button onClick={() => setShowReminders(false)} className="text-gray-400 hover:text-gray-600"><X size={16}/></button>
                        </div>
                        <div className="max-h-[400px] overflow-y-auto p-2 space-y-1">
                            {upcomingReminders.length > 0 ? upcomingReminders.map((rem, i) => (
                                <button 
                                    key={i} 
                                    onClick={() => { onLeadClick(rem.lead); setShowReminders(false); }}
                                    className="w-full text-left p-3 rounded-xl hover:bg-beige-50 transition-colors flex items-start gap-3 group"
                                >
                                    <div className={`mt-1 p-1.5 rounded-lg shrink-0 ${rem.type === 'INST' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'}`}>
                                        {rem.type === 'INST' ? <Hammer size={14}/> : <CalendarIcon size={14}/>}
                                    </div>
                                    <div className="flex-1 overflow-hidden">
                                        <div className="text-sm font-bold text-gray-800 group-hover:text-brand-orange transition-colors truncate">{rem.label}</div>
                                        <div className="text-[10px] font-bold text-gray-500 mt-0.5 flex items-center gap-1.5">
                                            <Clock size={10} />
                                            {rem.date.toLocaleString(language, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                    </div>
                                    <ChevronRight size={14} className="text-gray-300 group-hover:text-brand-orange mt-2 shrink-0" />
                                </button>
                            )) : (
                                <div className="p-10 text-center text-gray-400 italic text-sm">No events today or tomorrow.</div>
                            )}
                        </div>
                    </div>
                  </>
              )}
          </div>
       </div>

       {/* Grid with Horizontal Scroll */}
       <div className="overflow-x-auto custom-scrollbar pb-4 -mx-4 px-4 md:mx-0 md:px-0">
          <div className="grid grid-cols-7 gap-px bg-beige-300 rounded-lg overflow-hidden border border-beige-300 min-w-[700px]">
              {weekdayNames.map(d => (
                  <div key={d} className="bg-[#f3f0e8] p-3 text-center text-sm font-bold text-gray-600 capitalize">
                      {d}
                  </div>
              ))}

              {Array.from({ length: startDay }).map((_, i) => (
                <div key={`empty-${i}`} className="bg-white min-h-[120px]"></div>
              ))}

              {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1;
                  const events = getEventsForDay(day);
                  const isToday = new Date().toDateString() === new Date(year, month, day).toDateString();

                  return (
                      <div key={day} className={`bg-white min-h-[120px] p-2 hover:bg-gray-50 transition-colors ${isToday ? 'bg-orange-50/30' : ''}`}>
                          <div className={`text-sm font-bold mb-2 ${isToday ? 'text-brand-orange' : 'text-gray-400'}`}>{day}</div>
                          <div className="space-y-1">
                              {events.map((ev, idx) => (
                                  <button 
                                    key={idx} 
                                    onClick={() => onLeadClick(ev.lead)}
                                    className={`w-full text-left text-[10px] px-2 py-1 rounded truncate font-bold shadow-sm transition-all hover:scale-[1.03] active:scale-95
                                      ${ev.type === 'INST' ? 'bg-purple-100 text-purple-700 border border-purple-200' : 
                                        ev.type === 'VISIT' ? 'bg-blue-100 text-blue-700 border border-blue-200' :
                                        'bg-orange-100 text-orange-700 border border-orange-200'}
                                    `}
                                  >
                                      [{ev.type === 'INST' ? t.installation.substring(0,4).toUpperCase() : t.visit.substring(0,4).toUpperCase()}] {ev.label}
                                  </button>
                              ))}
                          </div>
                      </div>
                  );
              })}
          </div>
       </div>
       
       <div className="flex flex-wrap gap-4 mt-6 text-sm text-gray-600">
          <div className="flex items-center gap-2 font-bold"><span className="w-3 h-3 rounded bg-blue-100 border border-blue-200"></span> {t.visit}</div>
          <div className="flex items-center gap-2 font-bold"><span className="w-3 h-3 rounded bg-purple-100 border border-purple-200"></span> {t.installation}</div>
       </div>

       <style>{`
          @keyframes swing {
              0% { transform: rotate(0); }
              10% { transform: rotate(10deg); }
              30% { transform: rotate(-10deg); }
              45% { transform: rotate(5deg); }
              55% { transform: rotate(-5deg); }
              60% { transform: rotate(0); }
          }
          .animate-swing {
              animation: swing 2s ease infinite;
              transform-origin: top center;
          }
       `}</style>
    </div>
  );
};
