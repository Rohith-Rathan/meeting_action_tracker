import DayCell from './DayCell';
import styles from './MonthGrid.module.css';

const WEEKDAYS = [
  ['SUN', 'Sunday'],
  ['MON', 'Monday'],
  ['TUE', 'Tuesday'],
  ['WED', 'Wednesday'],
  ['THU', 'Thursday'],
  ['FRI', 'Friday'],
  ['SAT', 'Saturday'],
];

export default function MonthGrid({ title, grid, meetingsByDate, today, compact, ...handlers }) {
  return (
    <div className={styles.wrapper}>
      <table className={styles.grid}>
        <caption className="visually-hidden">{title}</caption>
        <thead>
          <tr>
            {WEEKDAYS.map(([short, full]) => (
              <th key={short} scope="col" abbr={full}>
                {compact ? short.charAt(0) : short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.map((week) => (
            <tr key={week[0].iso}>
              {week.map((cell) => (
                <DayCell
                  key={cell.iso}
                  cell={cell}
                  meetings={meetingsByDate.get(cell.iso) ?? []}
                  isToday={cell.iso === today}
                  compact={compact}
                  {...handlers}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
