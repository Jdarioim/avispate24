import { useEffect, useState } from 'react';

export function ChristmasGarland() {
  const [bulbCount, setBulbCount] = useState<number>(() =>
    typeof window !== 'undefined' && window.innerWidth < 600 ? 14 : 26
  );

  useEffect(() => {
    const onResize = () => {
      setBulbCount(window.innerWidth < 600 ? 14 : 26);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <div className="garland-wrap" aria-hidden="true">
      <div className="garland-wire" />
      <div className="garland-bulbs">
        {Array.from({ length: bulbCount }, (_, i) => (
          <span key={i} className="bulb" />
        ))}
      </div>
    </div>
  );
}
