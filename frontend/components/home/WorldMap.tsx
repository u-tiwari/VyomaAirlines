'use client';
import { useEffect, useRef, useState } from 'react';

interface City {
  code: string;
  name: string;
  x: number;
  y: number;
  isInternational: boolean;
}
interface Route {
  from: string;
  to: string;
  airline: string;
  flightNumber: string;
  isDomestic: boolean;
  color: string;
}
interface AnimatedPlane {
  routeIndex: number;
  progress: number;
  speed: number;
}

export default function WorldMap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoveredRoute, setHoveredRoute] = useState<number | null>(null);
  const animationRef = useRef<number>(0);
  const planesRef = useRef<AnimatedPlane[]>([]);

  const cities: City[] = [
    { code: 'DEL', name: 'Delhi',      x: 48, y: 18, isInternational: false },
    { code: 'JAI', name: 'Jaipur',     x: 42, y: 22, isInternational: false },
    { code: 'LKO', name: 'Lucknow',    x: 55, y: 21, isInternational: false },
    { code: 'AMD', name: 'Ahmedabad',  x: 38, y: 32, isInternational: false },
    { code: 'BOM', name: 'Mumbai',     x: 40, y: 46, isInternational: false },
    { code: 'PNQ', name: 'Pune',       x: 42, y: 50, isInternational: false },
    { code: 'GOI', name: 'Goa',        x: 41, y: 57, isInternational: false },
    { code: 'CCU', name: 'Kolkata',    x: 68, y: 35, isInternational: false },
    { code: 'HYD', name: 'Hyderabad',  x: 50, y: 62, isInternational: false },
    { code: 'BLR', name: 'Bangalore',  x: 48, y: 72, isInternational: false },
    { code: 'MAA', name: 'Chennai',    x: 56, y: 73, isInternational: false },
    { code: 'COK', name: 'Kochi',      x: 46, y: 82, isInternational: false },
    { code: 'LHR', name: 'London',     x:  5, y: 15, isInternational: true  },
    { code: 'FRA', name: 'Frankfurt',  x:  8, y: 18, isInternational: true  },
    { code: 'DOH', name: 'Doha',       x: 22, y: 40, isInternational: true  },
    { code: 'DXB', name: 'Dubai',      x: 25, y: 43, isInternational: true  },
    { code: 'SIN', name: 'Singapore',  x: 85, y: 78, isInternational: true  },
  ];

  const routes: Route[] = [
    { from: 'DEL', to: 'BOM', airline: 'IndiGo',            flightNumber: '6E101', isDomestic: true,  color: '#FF6B35' },
    { from: 'BOM', to: 'BLR', airline: 'Air India',         flightNumber: 'AI202', isDomestic: true,  color: '#FF6B35' },
    { from: 'BLR', to: 'HYD', airline: 'SpiceJet',          flightNumber: 'SG303', isDomestic: true,  color: '#FF6B35' },
    { from: 'DEL', to: 'CCU', airline: 'Vistara',           flightNumber: 'UK404', isDomestic: true,  color: '#FF6B35' },
    { from: 'MAA', to: 'GOI', airline: 'Air Asia India',    flightNumber: 'I5505', isDomestic: true,  color: '#FF6B35' },
    { from: 'PNQ', to: 'DEL', airline: 'IndiGo',            flightNumber: '6E605', isDomestic: true,  color: '#FF6B35' },
    { from: 'AMD', to: 'BOM', airline: 'SpiceJet',          flightNumber: 'SG706', isDomestic: true,  color: '#FF6B35' },
    { from: 'JAI', to: 'BLR', airline: 'Vistara',           flightNumber: 'UK807', isDomestic: true,  color: '#FF6B35' },
    { from: 'DEL', to: 'LHR', airline: 'Air India',         flightNumber: 'AI191', isDomestic: false, color: '#4ECDC4' },
    { from: 'BOM', to: 'DXB', airline: 'Emirates',          flightNumber: 'EK501', isDomestic: false, color: '#4ECDC4' },
    { from: 'BLR', to: 'SIN', airline: 'Singapore Airlines',flightNumber: 'SQ406', isDomestic: false, color: '#4ECDC4' },
    { from: 'DEL', to: 'DOH', airline: 'Qatar Airways',     flightNumber: 'QR579', isDomestic: false, color: '#4ECDC4' },
    { from: 'BOM', to: 'FRA', airline: 'Lufthansa',         flightNumber: 'LH761', isDomestic: false, color: '#4ECDC4' },
    { from: 'COK', to: 'DXB', airline: 'Air India',         flightNumber: 'AI316', isDomestic: false, color: '#4ECDC4' },
  ];

  useEffect(() => {
    planesRef.current = routes.map((_, index) => ({
      routeIndex: index,
      progress: Math.random(),
      speed: 0.002 + Math.random() * 0.003,
    }));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const updateCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width  = rect.width  * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    updateCanvasSize();
    window.addEventListener('resize', updateCanvasSize);

    const animate = () => {
      const rect = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);
      drawIndiaOutline(ctx, rect.width, rect.height);
      routes.forEach((route, index) => drawRoute(ctx, route, rect.width, rect.height, hoveredRoute === index));
      cities.forEach(city => drawCity(ctx, city, rect.width, rect.height));
      planesRef.current.forEach(plane => {
        drawPlane(ctx, routes[plane.routeIndex], plane.progress, rect.width, rect.height, hoveredRoute === plane.routeIndex);
        plane.progress = (plane.progress + plane.speed) % 1;
      });
      animationRef.current = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.removeEventListener('resize', updateCanvasSize);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [hoveredRoute]);

  /**
   * Projects real lat/lng → canvas pixel coordinates.
   *
   * Bounding box of India (with margins):
   *   Lat  6.5N – 37.5N   (south → top of canvas)
   *   Lng 67.0E – 98.5E   (west  → left of canvas)
   *
   * Canvas occupancy: x 19%–82%, y 4%–96%
   * This matches where the city dots already sit so the shape surrounds them.
   */
  const drawIndiaOutline = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const LAT_MIN = 6.5,  LAT_MAX = 37.5;
    const LNG_MIN = 67.0, LNG_MAX = 98.5;
    const LEFT = 0.19, RIGHT = 0.82, TOP = 0.04, BOTTOM = 0.96;

    const project = (lat: number, lng: number): [number, number] => {
      const px = LEFT   + ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * (RIGHT  - LEFT);
      const py = BOTTOM - ((lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * (BOTTOM - TOP);
      return [px * width, py * height];
    };

    // Accurate India border — [lat, lng] pairs, clockwise from NW corner
    const border: [number, number][] = [
      // Gujarat / Rann of Kutch
      [23.6,68.4],[23.8,68.2],[24.3,68.3],[24.7,68.8],[25.1,68.5],
      [24.9,68.0],[24.4,67.5],[23.9,67.2],[23.2,67.5],[22.8,68.2],
      [22.4,68.8],[22.0,69.0],[21.4,69.2],[21.1,69.8],[20.9,70.4],
      [21.3,70.9],[21.5,71.5],[21.4,72.0],[21.0,72.4],[20.8,72.8],[20.5,72.9],
      // Gujarat south coast
      [20.2,72.7],[19.8,72.8],[19.2,72.9],[18.9,72.8],
      // Maharashtra coast
      [18.3,73.0],[17.8,73.1],[17.2,73.3],
      // Goa
      [16.8,73.6],[15.8,73.7],[15.0,73.9],
      // Karnataka coast
      [14.5,74.1],[13.8,74.4],[13.0,74.7],
      // Kerala
      [12.5,74.9],[12.0,75.2],[11.5,75.5],[11.0,75.8],
      [10.5,76.0],[10.0,76.2],[9.5,76.5],[8.8,76.8],[8.4,77.2],[8.2,77.6],
      // Kanyakumari tip
      [8.0,77.5],[8.1,78.0],
      // Tamil Nadu east coast
      [8.5,78.2],[9.0,78.8],[9.5,79.2],[10.0,79.8],
      [10.5,79.9],[11.0,79.8],[11.5,79.7],[12.0,80.1],[12.5,80.2],[13.0,80.3],[13.5,80.2],
      // Andhra Pradesh / Odisha
      [14.0,80.2],[14.5,80.1],[15.0,80.0],[15.5,80.1],
      [16.0,80.3],[16.5,80.4],[17.0,81.0],[17.5,81.3],
      [18.0,83.5],[18.5,84.2],[19.0,84.7],[19.5,85.1],
      [20.0,86.0],[20.5,86.5],[21.0,87.0],
      // West Bengal / Sundarbans
      [21.5,87.2],[22.0,87.5],[22.2,87.8],
      [21.6,88.0],[21.5,88.5],[21.8,88.7],
      [22.0,89.0],[22.1,89.5],[21.8,89.8],[21.5,89.9],[21.6,90.0],
      // Bangladesh border heading north
      [22.5,89.0],[23.0,88.7],[23.5,88.5],[24.0,88.3],[24.5,88.1],[25.0,88.0],
      // Sikkim / North Bengal
      [25.5,88.5],[26.0,89.0],[26.5,89.5],[27.0,89.8],[27.3,90.5],
      // Arunachal Pradesh
      [27.5,91.5],[27.8,92.5],[28.0,93.5],[28.2,94.5],[28.4,95.5],[28.5,96.5],[28.3,97.4],
      // Nagaland / Manipur / Mizoram going south
      [27.8,97.0],[27.2,96.5],[26.5,96.0],[26.0,95.5],[25.5,95.0],
      [25.0,94.0],[24.5,93.5],[24.0,93.0],[23.5,92.8],[23.0,92.5],[22.5,92.5],[22.0,92.8],
      // Tripura / south border
      [23.0,91.8],[23.5,91.5],[23.7,90.8],
      [24.0,90.5],[24.5,90.0],[24.8,89.8],[25.0,89.5],[25.3,89.0],[25.5,88.5],
      // Assam / Bhutan border going west
      [26.0,90.0],[26.5,90.5],[26.8,91.0],[27.0,91.5],
      [27.3,91.0],[27.5,90.0],[27.5,89.0],[27.4,88.0],[27.3,87.0],[27.2,86.0],
      // Nepal / Uttar Pradesh / Uttarakhand
      [27.1,85.0],[27.0,84.0],[27.0,83.0],[26.9,82.0],
      [26.8,81.0],[26.7,80.0],[26.8,79.0],[26.9,78.0],[27.0,77.0],
      // Himachal / Punjab foothills
      [27.2,76.0],[27.4,75.0],[27.5,74.0],
      // Rajasthan / Pakistan border
      [27.8,73.0],[28.1,72.0],[28.3,71.0],[28.5,70.0],[28.7,69.5],[29.0,69.2],
      [29.5,68.9],[30.0,68.5],[30.5,68.2],[31.0,68.0],
      // Punjab / J&K
      [31.5,68.1],[32.0,68.5],[32.5,68.8],
      [33.0,69.5],[33.5,70.0],[34.0,71.0],[34.5,72.0],[35.0,73.0],[35.5,74.5],[35.8,76.0],
      // Ladakh / LoC
      [36.0,77.0],[36.2,78.0],[36.3,79.0],
      [35.5,79.5],[35.0,80.0],
      [34.5,78.5],[34.0,77.5],[33.5,76.5],[33.0,75.5],[32.5,74.5],[32.0,74.0],
      [31.5,73.5],[31.0,73.0],[30.5,72.5],[30.0,72.0],[29.5,71.0],[29.0,70.0],
      // Close to Gujarat
      [28.0,69.0],[27.0,68.8],[26.0,68.5],[25.0,68.4],[24.3,68.3],[23.6,68.4],
    ];

    // Subtle grid
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    for (let i = 0; i < 5; i++) {
      const x = (i / 4) * width;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
      const y = (i / 4) * height;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }
    ctx.setLineDash([]);

    // India shape
    ctx.save();
    ctx.shadowColor = 'rgba(255,255,255,0.55)';
    ctx.shadowBlur  = 22;
    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.fillStyle   = 'rgba(255,255,255,0.07)';
    ctx.lineWidth   = 2.5;

    ctx.beginPath();
    border.forEach(([lat, lng], i) => {
      const [px, py] = project(lat, lng);
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  const drawRoute = (
    ctx: CanvasRenderingContext2D, route: Route,
    width: number, height: number, isHovered: boolean
  ) => {
    const fromCity = cities.find(c => c.code === route.from);
    const toCity   = cities.find(c => c.code === route.to);
    if (!fromCity || !toCity) return;
    const fX = (fromCity.x/100)*width, fY = (fromCity.y/100)*height;
    const tX = (toCity.x/100)*width,   tY = (toCity.y/100)*height;
    const mX = (fX+tX)/2, mY = (fY+tY)/2 - Math.abs(tX-fX)*0.08;

    ctx.strokeStyle = isHovered ? route.color : `${route.color}60`;
    ctx.lineWidth   = isHovered ? 3 : 1.5;
    ctx.setLineDash(route.isDomestic ? [] : [8,4]);
    ctx.beginPath(); ctx.moveTo(fX,fY); ctx.quadraticCurveTo(mX,mY,tX,tY); ctx.stroke();
    ctx.setLineDash([]);

    if (isHovered) {
      ctx.shadowColor=route.color; ctx.shadowBlur=20;
      ctx.strokeStyle=route.color; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(fX,fY); ctx.quadraticCurveTo(mX,mY,tX,tY); ctx.stroke();
      ctx.shadowBlur=0;
    }
  };

  const drawCity = (ctx: CanvasRenderingContext2D, city: City, width: number, height: number) => {
    const x=(city.x/100)*width, y=(city.y/100)*height;
    ctx.fillStyle = city.isInternational ? '#4ECDC4' : '#FF6B35';
    ctx.beginPath(); ctx.arc(x,y,city.isInternational?5:4,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = city.isInternational ? 'rgba(78,205,196,0.4)' : 'rgba(255,107,53,0.4)';
    ctx.lineWidth=2;
    ctx.beginPath(); ctx.arc(x,y,city.isInternational?8:7,0,Math.PI*2); ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,0.9)'; ctx.font='11px Inter,sans-serif'; ctx.textAlign='center';
    ctx.fillText(city.code,x,y-12);
  };

  const drawPlane = (
    ctx: CanvasRenderingContext2D, route: Route, progress: number,
    width: number, height: number, isHovered: boolean
  ) => {
    const fromCity = cities.find(c=>c.code===route.from);
    const toCity   = cities.find(c=>c.code===route.to);
    if (!fromCity||!toCity) return;
    const fX=(fromCity.x/100)*width, fY=(fromCity.y/100)*height;
    const tX=(toCity.x/100)*width,   tY=(toCity.y/100)*height;
    const mX=(fX+tX)/2, mY=(fY+tY)/2-Math.abs(tX-fX)*0.08;
    const t=progress;
    const px=(1-t)*(1-t)*fX+2*(1-t)*t*mX+t*t*tX;
    const py=(1-t)*(1-t)*fY+2*(1-t)*t*mY+t*t*tY;
    const t2=Math.min(t+0.01,1);
    const nx=(1-t2)*(1-t2)*fX+2*(1-t2)*t2*mX+t2*t2*tX;
    const ny=(1-t2)*(1-t2)*fY+2*(1-t2)*t2*mY+t2*t2*tY;
    const angle=Math.atan2(ny-py,nx-px);
    ctx.save(); ctx.translate(px,py); ctx.rotate(angle);
    const ps=isHovered?12:8;
    ctx.fillStyle=route.color;
    ctx.beginPath(); ctx.moveTo(ps,0); ctx.lineTo(-ps*.5,-ps*.3); ctx.lineTo(-ps*.5,ps*.3); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(-ps*.3,-ps*.6); ctx.lineTo(-ps*.3,ps*.6); ctx.closePath(); ctx.fill();
    if (isHovered) {
      ctx.shadowColor=route.color; ctx.shadowBlur=15;
      ctx.beginPath(); ctx.arc(0,0,ps*.8,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas=canvasRef.current; if(!canvas) return;
    const rect=canvas.getBoundingClientRect();
    const mx=e.clientX-rect.left, my=e.clientY-rect.top;
    let found: number|null=null;
    for (let i=0;i<routes.length;i++) {
      const from=cities.find(c=>c.code===routes[i].from);
      const to=cities.find(c=>c.code===routes[i].to);
      if(!from||!to) continue;
      const fX=(from.x/100)*rect.width, fY=(from.y/100)*rect.height;
      const tX=(to.x/100)*rect.width,   tY=(to.y/100)*rect.height;
      const cX=(fX+tX)/2, cY=(fY+tY)/2-Math.abs(tX-fX)*0.08;
      for (let t=0;t<=1;t+=0.05) {
        const x=(1-t)*(1-t)*fX+2*(1-t)*t*cX+t*t*tX;
        const y=(1-t)*(1-t)*fY+2*(1-t)*t*cY+t*t*tY;
        if (Math.hypot(mx-x,my-y)<15) { found=i; break; }
      }
      if (found!==null) break;
    }
    setHoveredRoute(found);
  };

  return (
    <div className="relative w-full h-full min-h-[400px] md:min-h-[500px] lg:min-h-[600px]">
      <canvas
        ref={canvasRef}
        className="w-full h-full cursor-pointer"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredRoute(null)}
        aria-label="Interactive map of India showing flight routes"
      />
      <div className="absolute bottom-4 left-4 glass rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-semibold text-white mb-2">Flight Routes</h3>
        <div className="space-y-2 text-xs text-soft-gray">
          <div className="flex items-center gap-2">
            <div className="w-8 h-0.5 bg-[#FF6B35]" /><span>Domestic (Solid)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-0.5 bg-[#4ECDC4]" />
            <div className="w-2 h-0.5 bg-transparent" />
            <div className="w-2 h-0.5 bg-[#4ECDC4]" />
            <span>International (Dashed)</span>
          </div>
        </div>
        <div className="pt-2 border-t border-white/10 space-y-2">
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-[#FF6B35]" /><span>Indian Cities</span></div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-[#4ECDC4]" /><span>International</span></div>
        </div>
      </div>
      {hoveredRoute !== null && (
        <div className="absolute top-4 right-4 glass-strong rounded-lg p-4 animate-slide-down min-w-[200px]">
          <div className="flex items-center gap-2 mb-2">
            <div className={`w-2 h-2 rounded-full ${routes[hoveredRoute].isDomestic?'bg-[#FF6B35]':'bg-[#4ECDC4]'}`} />
            <p className="text-xs font-medium text-soft-gray">{routes[hoveredRoute].isDomestic?'Domestic':'International'}</p>
          </div>
          <p className="text-sm font-semibold text-white">
            {cities.find(c=>c.code===routes[hoveredRoute].from)?.name} → {cities.find(c=>c.code===routes[hoveredRoute].to)?.name}
          </p>
          <p className="text-xs text-soft-gray mt-1">{routes[hoveredRoute].airline}</p>
          <p className="text-xs text-soft-gray">Flight {routes[hoveredRoute].flightNumber}</p>
        </div>
      )}
    </div>
  );
}