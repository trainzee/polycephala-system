import { useEffect, useState } from 'react';

interface FpsCounterProps {
  getFps: () => number;
}

export default function FpsCounter({ getFps }: FpsCounterProps) {
  const [fps, setFps] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setFps(getFps()), 250);
    return () => clearInterval(id);
  }, [getFps]);

  return <div className="fps-counter">{fps.toFixed(0)} fps</div>;
}
