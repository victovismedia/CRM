
import React, { useState } from 'react';
import { Lead } from '../types';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Language } from '../translations';

interface CalendarViewProps {
  leads: Lead[];
  language: Language;
  t: any;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ leads, language, t }) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 = Sun, 1 = Mon
  
  // Adjust for Monday start (0=Mon, 6=Sun)
  const startDay = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;

  const handlePrev = () => setCurrentDate(new Date(year, month - 1, 1));
  const handleNext = () => setCurrentDate(new Date(year, month + 1, 1));

  // Get localized days of the week starting from Monday
  const weekdayNames = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(2021, 0, 4 + i); // Jan 4th 2021 was a Monday
      return new Intl.DateTimeFormat(language, { weekday: 'short' }).format(date);
  });

  const getEventsForDay = (day: number) => {
      const events: {type: string, label: string}[] = [];
      const checkDate = new Date(year, month, day);
      const dateStr = checkDate.toDateString();

      leads.forEach(lead => {
          // Installation
          if (lead.installationDate) {
              const d = new Date(lead.installationDate);
              if (d.toDateString() === dateStr) {
                  events.push({ type: 'INST', label: lead.name });
              }
          }
          // Visit
          if (lead.visitDate) {
              const d = new Date(lead.visitDate);
              if (d.toDateString() === dateStr) {
                  events.push({ type: 'VISIT', label: lead.name });
              }
          }
      });
      
      return events;
  };

  return (
    <div className="bg-[#fcfbf9] rounded-xl shadow-sm border border-beige-300 p-6 animate-in fade-in">
       <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800 capitalize">
             {new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' }).format(currentDate)}
          </h2>
          <div className="flex gap-2">
             <button onClick={handlePrev} className="p-2 hover:bg-beige-200 rounded-full text-gray-600 transition-colors"><ChevronLeft/></button>
             <button onClick={handleNext} className="p-2 hover:bg-beige-200 rounded-full text-gray-600 transition-colors"><ChevronRight/></button>
          </div>
       </div>

       <div className="grid grid-cols-7 gap-px bg-beige-300 rounded-lg overflow-hidden border border-beige-300">
          {weekdayNames.map(d => (
              <div key={d} className="bg-[#f3f0e8] p-3 text-center text-sm font-bold text-gray-600 capitalize">
                  {d}
              </div>
          ))}

          {/* Empty cells for start of month */}
          {Array.from({ length: startDay }).map((_, i) => (
             <div key={`empty-${i}`} className="bg-white min-h-[120px]"></div>
          ))}

          {/* Days */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const events = getEventsForDay(day);
              const isToday = new Date().toDateString() === new Date(year, month, day).toDateString();

              return (
                  <div key={day} className={`bg-white min-h-[120px] p-2 hover:bg-gray-50 transition-colors ${isToday ? 'bg-orange-50/30' : ''}`}>
                      <div className={`text-sm font-bold mb-2 ${isToday ? 'text-brand-orange' : 'text-gray-400'}`}>{day}</div>
                      <div className="space-y-1">
                          {events.map((ev, idx) => (
                              <div key={idx} className={`text-[10px] px-1.5 py-1 rounded truncate font-bold shadow-sm
                                ${ev.type === 'INST' ? 'bg-purple-100 text-purple-700' : 
                                  ev.type === 'VISIT' ? 'bg-blue-100 text-blue-700' :
                                  'bg-orange-100 text-orange-700'}
                              `}>
                                  [{ev.type === 'INST' ? t.installation.substring(0,4).toUpperCase() : t.visit.substring(0,4).toUpperCase()}] {ev.label}
                              </div>
                          ))}
                      </div>
                  </div>
              );
          })}
       </div>
       
       <div className="flex gap-4 mt-6 text-sm text-gray-600">
          <div className="flex items-center gap-2 font-bold"><span className="w-3 h-3 rounded bg-blue-100 border border-blue-200"></span> {t.visit}</div>
          <div className="flex items-center gap-2 font-bold"><span className="w-3 h-3 rounded bg-purple-100 border border-purple-200"></span> {t.installation}</div>
       </div>
    </div>
  );
};
